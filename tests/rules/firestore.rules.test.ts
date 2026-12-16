import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from '../../src/data/sampleBlueprint';

const PROJECT_ID = 'projectmentor-rules-test';

let testEnv: RulesTestEnvironment;

describe('Cloud Firestore Security Rules (Emulator Suite)', () => {
  beforeAll(async () => {
    const rules = readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('denies all unauthenticated reads and writes', async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauthDb, 'users', 'alice')));
    await assertFails(setDoc(doc(unauthDb, 'users', 'alice'), { name: 'Anon' }));
    await assertFails(getDoc(doc(unauthDb, 'users', 'alice', 'projects', 'p1')));
    await assertFails(getDoc(doc(unauthDb, 'admin', 'secrets')));
  });

  it('allows owner profile CRUD and blocks cross-user access & privilege escalation', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    const bobDb = testEnv.authenticatedContext('bob').firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        name: 'Alice Student',
        degree: 'B.Tech',
        branch: 'CSE',
        skills: ['Python', 'React'],
        interests: ['AI'],
        preferredTechnologies: ['FastAPI'],
        experienceLevel: 'Intermediate',
        availableDuration: '3–4 months',
        preferredDifficulty: 'Intermediate',
        updatedAt: '2026-12-16T00:00:00.000Z',
      })
    );

    await assertSucceeds(getDoc(doc(aliceDb, 'users', 'alice')));

    // Cross-user read/write/delete denied
    await assertFails(getDoc(doc(bobDb, 'users', 'alice')));
    await assertFails(setDoc(doc(bobDb, 'users', 'alice'), { name: 'Hacked' }));
    await assertFails(deleteDoc(doc(bobDb, 'users', 'alice')));

    // Disallowed privilege field denied even for owner
    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice'),
        { isAdmin: true },
        { merge: true }
      )
    );
  });

  it('enforces project ownership, validation, and immutable fields', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    const projectRefAlice = doc(
      aliceDb,
      'users',
      'alice',
      'projects',
      SAMPLE_VISION_PULSE_BLUEPRINT.id
    );

    await assertSucceeds(
      setDoc(projectRefAlice, {
        ...SAMPLE_VISION_PULSE_BLUEPRINT,
        savedAt: '2026-12-16T00:00:00.000Z',
      })
    );

    // Owner partial status & progress updates succeed
    await assertSucceeds(updateDoc(projectRefAlice, { status: 'Development' }));
    await assertSucceeds(
      updateDoc(projectRefAlice, { completedTasks: ['0:0'], progressPercent: 8 })
    );

    // Cross-user read/update/delete denied
    const projectRefBob = doc(
      bobDb,
      'users',
      'alice',
      'projects',
      SAMPLE_VISION_PULSE_BLUEPRINT.id
    );
    await assertFails(getDoc(projectRefBob));
    await assertFails(updateDoc(projectRefBob, { status: 'Completed' }));
    await assertFails(deleteDoc(projectRefBob));

    // Immutable id/createdAt cannot be tampered with
    await assertFails(updateDoc(projectRefAlice, { id: 'tampered-id' }));
    await assertFails(
      updateDoc(projectRefAlice, { createdAt: '2020-01-01T00:00:00.000Z' })
    );

    // Invalid status or out-of-range progressPercent denied
    await assertFails(updateDoc(projectRefAlice, { status: 'HackStatus' }));
    await assertFails(updateDoc(projectRefAlice, { progressPercent: 150 }));

    // Privilege escalation on project denied
    await assertFails(updateDoc(projectRefAlice, { role: 'admin' }));

    // Default-deny other collections
    await assertFails(setDoc(doc(aliceDb, 'otherCollection', 'doc1'), { hello: 'world' }));
  });
});
