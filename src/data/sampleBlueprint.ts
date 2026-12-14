import type { ProjectIdea } from '../types/project';

export interface VivaQAItem {
  question: string;
  answer: string;
  focusTag: string;
}

export const SAMPLE_VISION_PULSE_BLUEPRINT: ProjectIdea = {
  id: 'sample-visionpulse-dr-triage',
  title: 'VisionPulse: Edge-Assisted Diabetic Retinopathy Triage System',
  description:
    'A clinical decision-support platform that screens retinal fundus images at primary care clinics using a quantized MobileNetV3/EfficientNet-B0 ensemble with Grad-CAM visual heatmaps and offline-first edge inference.',
  problemStatement:
    'Over 45% of diabetic patients in rural and semi-urban clinics miss annual retinopathy screening due to a shortage of ophthalmologists and unreliable broadband connectivity for cloud-only AI diagnostics.',
  objectives: [
    'Achieve >= 0.90 AUC-ROC on referable Diabetic Retinopathy (DR grades 2–4) using a lightweight <12 MB ONNX model.',
    'Generate calibrated Grad-CAM lesion heatmaps in under 450ms on CPU/edge hardware so clinicians can verify microaneurysms and exudates.',
    'Provide an offline-capable clinic triage queue that syncs encrypted patient screening logs when connectivity returns.',
    'Reduce false-negative referrals through uncertainty-aware confidence thresholding (Monte Carlo Dropout / Temperature Scaling).',
  ],
  targetUsers: [
    'Primary Care Technicians & Optometrists',
    'Consulting Ophthalmologists (Tele-triage)',
    'Rural Health Clinic Administrators',
  ],
  features: [
    'Fundus image quality pre-check (blur, illumination, and optic-disc centering gate)',
    '5-grade ICDR severity classification (No DR to Proliferative DR) with confidence score',
    'Interactive Grad-CAM++ lesion overlay slider for clinical explainability',
    'Patient triage queue with urgent referral flagging and printable PDF screening report',
  ],
  advancedFeatures: [
    'INT8 ONNX Runtime quantization for offline laptop/Raspberry Pi clinic deployment',
    'Temperature-scaled probability calibration + out-of-distribution rejection',
    'Differential privacy & DICOM/FHIR-compatible anonymized screening export',
  ],
  technologyStack: [
    'React 19',
    'TypeScript',
    'FastAPI',
    'PyTorch',
    'ONNX Runtime',
    'OpenCV',
    'PostgreSQL',
    'Docker',
  ],
  aiTechniques: [
    'Transfer Learning (EfficientNet-B0 / MobileNetV3)',
    'Ben Graham Preprocessing & CLAHE',
    'Grad-CAM++ Visual Explainability',
    'Post-Training INT8 Quantization',
  ],
  datasetSuggestions: [
    {
      name: 'APTOS 2019 Blindness Detection',
      source: 'Kaggle (Aravind Eye Hospital)',
      description: '3,662 high-resolution retinal fundus images graded 0–4 across diverse camera hardware.',
    },
    {
      name: 'EyePACS Diabetic Retinopathy',
      source: 'Kaggle / EyePACS',
      description: '35,126 labeled retinal images ideal for pretraining and handling class imbalance.',
    },
    {
      name: 'IDRiD (Indian Diabetic Retinopathy Image Dataset)',
      source: 'IEEE DataPort',
      description: 'Pixel-level lesion segmentation masks for validating Grad-CAM localization accuracy.',
    },
  ],
  architecture:
    'Stage 1 (Clinic Edge Client): React PWA captures fundus photo, runs client-side blur/exposure validation, and submits to local FastAPI edge node. Stage 2 (API & Quality Gate): FastAPI validates image dimensions, strips EXIF PII, and runs OpenCV Ben Graham circular cropping + CLAHE enhancement. Stage 3 (ONNX Inference & XAI): Quantized EfficientNet-B0 predicts 5-class probabilities and generates Grad-CAM++ heatmaps. Stage 4 (Persistence & Sync): PostgreSQL stores encrypted screening metadata and syncs de-identified tele-ophthalmology referrals to cloud.',
  developmentRoadmap: [
    {
      phase: 'Phase 1: Literature Review & Dataset Curation',
      duration: 'Weeks 1–2',
      tasks: [
        'Benchmark APTOS 2019 & IDRiD class distributions and design patient-stratified splits',
        'Implement Ben Graham circular crop + CLAHE preprocessing pipeline in OpenCV',
        'Define clinical UI wireframes and FastAPI OpenAPI schema',
      ],
    },
    {
      phase: 'Phase 2: Baseline & Explainable Model Training',
      duration: 'Weeks 3–5',
      tasks: [
        'Train EfficientNet-B0 baseline with focal loss to handle class imbalance',
        'Integrate Grad-CAM++ heatmap generation and validate against IDRiD lesion masks',
        'Apply temperature scaling and export model to INT8 ONNX Runtime',
      ],
    },
    {
      phase: 'Phase 3: Full-Stack Triage Platform',
      duration: 'Weeks 6–9',
      tasks: [
        'Build FastAPI inference + image quality gate microservice',
        'Develop React triage dashboard with interactive heatmap opacity slider',
        'Implement PostgreSQL screening records and offline-ready sync queue',
      ],
    },
    {
      phase: 'Phase 4: Clinical Validation, Deployment & Viva Prep',
      duration: 'Weeks 10–12',
      tasks: [
        'Run cross-dataset generalization tests (train on EyePACS, test on APTOS)',
        'Containerize stack with Docker Compose and benchmark edge CPU latency',
        'Compile ablation study, confusion matrices, and final capstone defense deck',
      ],
    },
  ],
  testingStrategy: [
    'Stratified K-fold cross-validation reporting Quadratic Weighted Kappa (QWK) and macro-F1',
    'Cross-dataset generalization audit (EyePACS -> APTOS) to prove domain robustness',
    'Pytest API contract & latency tests verifying <500ms P95 inference on CPU',
    'Grad-CAM IoU/pointing-game check against IDRiD ground-truth microaneurysm masks',
  ],
  deploymentStrategy:
    'Dockerized FastAPI + ONNX Runtime edge container paired with a React static bundle served via Nginx/Vercel, using PostgreSQL with automated daily backups and TLS-encrypted sync.',
  difficulty: 'Advanced',
  timeline: '3–4 months',
  futureImprovements: [
    'Multi-disease screening head for Glaucoma (cup-to-disc ratio) and AMD',
    'Federated learning across participating clinics without sharing raw patient images',
  ],
  risks: [
    'Severe class imbalance in Grade 3/4 DR — mitigate with ordinal focal loss and targeted augmentation.',
    'Low-quality camera artifacts in rural clinics — mitigate with automated Laplacian blur & brightness rejection gate.',
    'Overconfident predictions on non-retinal uploads — mitigate with Mahalanobis/entropy OOD detector.',
  ],
  nonFunctionalRequirements: [
    'Inference + Grad-CAM overlay completed in <500ms on standard 4-core CPU without GPU',
    'Zero raw patient PII stored in model telemetry logs (HIPAA/DPDP aligned)',
    'Responsive clinician UI operable on 1024px clinic tablets and desktop monitors',
  ],
  modules: [
    {
      name: 'Image Quality & Preprocessing Gate',
      purpose: 'Rejects ungradable fundus scans and normalizes lighting across camera vendors.',
      components: ['Laplacian Blur Detector', 'Circular ROI Cropper', 'CLAHE Contrast Enhancer'],
    },
    {
      name: 'Quantized Inference & XAI Engine',
      purpose: 'Executes fast ONNX inference and produces clinician-verifiable heatmaps.',
      components: ['ONNX Runtime Session', 'Temperature Scaler', 'Grad-CAM++ Overlay Generator'],
    },
    {
      name: 'Clinic Triage & Sync Portal',
      purpose: 'Manages patient queues, urgency sorting, and printable referral summaries.',
      components: ['Heatmap Viewer', 'Urgency Queue', 'PDF Referral Exporter'],
    },
  ],
  databaseDesign: [
    {
      entity: 'patients',
      description: 'Pseudonymized clinic patient record with diabetes duration metadata.',
      fields: ['id: UUID PK', 'clinic_code: VARCHAR(32)', 'age_group: VARCHAR(16)', 'diabetes_years: INT'],
    },
    {
      entity: 'screenings',
      description: 'Fundus scan inference result, calibrated confidence, and clinician review status.',
      fields: [
        'id: UUID PK',
        'patient_id: UUID FK',
        'predicted_grade: SMALLINT (0-4)',
        'confidence: FLOAT',
        'referable_flag: BOOLEAN',
        'heatmap_uri: TEXT',
        'reviewed_by: VARCHAR(64)',
        'created_at: TIMESTAMPTZ',
      ],
    },
    {
      entity: 'audit_logs',
      description: 'Immutable compliance log for clinical overrides and model version traceability.',
      fields: ['id: BIGSERIAL PK', 'screening_id: UUID FK', 'model_version: VARCHAR(32)', 'action: VARCHAR(64)', 'timestamp: TIMESTAMPTZ'],
    },
  ],
  aiMlPipeline: [
    {
      step: '1. Quality Gate & Normalization',
      description: 'Detect black borders, apply circular fundus mask, and enhance blood vessel contrast via CLAHE.',
      tools: 'OpenCV, NumPy',
    },
    {
      step: '2. Ordinal Classification Backbone',
      description: 'Fine-tune EfficientNet-B0 with ordinal regression + focal loss for imbalanced DR grades.',
      tools: 'PyTorch, timm, Albumentations',
    },
    {
      step: '3. Calibration & Explainability',
      description: 'Calibrate softmax scores with temperature scaling and compute Grad-CAM++ lesion maps.',
      tools: 'PyTorch Grad-CAM, SciPy',
    },
    {
      step: '4. Edge Quantization & Serving',
      description: 'Export static graph to INT8 ONNX model for sub-second CPU inference in clinics.',
      tools: 'ONNX Runtime, FastAPI',
    },
  ],
  feasibility: {
    skillMatch: 86,
    timeFeasibility: 82,
    datasetAvailability: 94,
    technicalComplexity: 79,
    cost: '$0 (Colab/Kaggle T4 + Open Datasets)',
    aiComplexity: 'High (Medical CV + XAI + Quantization)',
    demoPotential: 'Exceptional — Live upload + Grad-CAM slider',
    estimatedDurationWeeks: 12,
    recommendedTeam: '2–3 Students (ML + Full-Stack)',
  },
  completedTasks: [],
  progressPercent: 0,
  status: 'Idea',
  domain: 'Healthcare',
  createdAt: '2026-01-15T10:00:00.000Z',
};

export const SAMPLE_VIVA_QA: VivaQAItem[] = [
  {
    focusTag: 'Evaluation Metric',
    question: 'Why did you use Quadratic Weighted Kappa (QWK) instead of plain Accuracy?',
    answer:
      'DR grades (0–4) are ordinal and heavily imbalanced (>70% Grade 0). A naive model predicting all 0s gets ~73% accuracy while missing every urgent case. QWK penalizes misclassifying Grade 4 as Grade 0 quadratically more than Grade 1 vs Grade 0, aligning with clinical risk.',
  },
  {
    focusTag: 'Explainability',
    question: 'How do you prove your Grad-CAM heatmaps highlight real lesions and not artifacts?',
    answer:
      'We evaluate localization quantitatively on the IDRiD dataset (which provides pixel-level microaneurysm and exudate masks) using the Pointing Game accuracy and IoU overlap, plus visually verify zero activation on circular border artifacts.',
  },
  {
    focusTag: 'Deployment',
    question: 'Why export to INT8 ONNX Runtime instead of hosting PyTorch on a GPU server?',
    answer:
      'Primary care clinics often lack dedicated GPUs and reliable internet. INT8 quantization shrinks EfficientNet-B0 by ~3.5x and cuts CPU inference latency below 450ms with <0.6% QWK drop, enabling offline triage.',
  },
  {
    focusTag: 'Generalization',
    question: 'How did you prevent data leakage when splitting retinal fundus images?',
    answer:
      'Left and right eye images from the same patient share vascular characteristics. We grouped splits strictly by patient_id before augmentation and validated cross-domain generalization by training on EyePACS and testing on unseen APTOS scans.',
  },
];
