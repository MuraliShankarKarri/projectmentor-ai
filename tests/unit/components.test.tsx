import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BlueprintView } from '../../src/components/BlueprintView';
import { Footer } from '../../src/components/Footer';
import { LandingView } from '../../src/components/LandingView';
import { MyProjectsView } from '../../src/components/MyProjectsView';
import { AuthModal } from '../../src/components/AuthModal';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from '../../src/data/sampleBlueprint';

describe('UI Components & Interactive Workflows', () => {
  it('renders personalized Footer with exact owner contact & social links', () => {
    render(<Footer />);
    expect(screen.getByText('CONNECT WITH ME')).toBeInTheDocument();
    expect(screen.getByText('Murali Shankar Karri')).toBeInTheDocument();

    const linkedinLinks = screen.getAllByRole('link', { name: /LinkedIn/i });
    expect(linkedinLinks[0]).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/murali-shankar-karri-1600a3389/'
    );
    expect(linkedinLinks[0]).toHaveAttribute('target', '_blank');
    expect(linkedinLinks[0]).toHaveAttribute('rel', 'noopener noreferrer');

    const githubLinks = screen.getAllByRole('link', { name: /GitHub/i });
    expect(githubLinks[0]).toHaveAttribute('href', 'https://github.com/MuraliShankarKarri/');

    const emailLinks = screen.getAllByRole('link', { name: /muralishankar713@gmail\.com/i });
    expect(emailLinks[0]).toHaveAttribute('href', 'mailto:muralishankar713@gmail.com');
  });

  it('switches LandingView sample blueprint tabs cleanly', () => {
    render(
      <LandingView
        onStartGenerator={vi.fn()}
        onInspectSampleBlueprint={vi.fn()}
        onOpenDashboard={vi.fn()}
      />
    );

    expect(screen.getByText('Problem Statement')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Viva Q&A' }));
    expect(
      screen.getByText(/Why did you use Quadratic Weighted Kappa/i)
    ).toBeInTheDocument();
  });

  it('updates task progress in BlueprintView when toggling checklist tasks', () => {
    const onProgressChange = vi.fn();
    render(
      <BlueprintView
        project={SAMPLE_VISION_PULSE_BLUEPRINT}
        isSaved={false}
        onBack={vi.fn()}
        onToggleSave={vi.fn()}
        onStatusChange={vi.fn()}
        onProgressChange={onProgressChange}
        onOpenMentor={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /Visual Roadmap & Checklist/i }));
    const firstTask = SAMPLE_VISION_PULSE_BLUEPRINT.developmentRoadmap[0].tasks[0];
    fireEvent.click(screen.getByRole('button', { name: firstTask }));

    expect(onProgressChange).toHaveBeenCalledTimes(1);
    expect(onProgressChange.mock.calls[0][1]).toEqual(['0:0']);
    expect(onProgressChange.mock.calls[0][2]).toBeGreaterThan(0);
  });

  it('filters and searches projects in MyProjectsView with delete confirmation', () => {
    const onDelete = vi.fn();
    render(
      <ToastProvider>
        <AuthProvider>
          <MyProjectsView
            projects={[SAMPLE_VISION_PULSE_BLUEPRINT]}
            loading={false}
            onOpenProject={vi.fn()}
            onStatusChange={vi.fn()}
            onDeleteProject={onDelete}
            onStartGenerator={vi.fn()}
          />
        </AuthProvider>
      </ToastProvider>
    );

    const search = screen.getByLabelText('Search saved projects');
    fireEvent.change(search, { target: { value: 'NonExistentProjectXYZ' } });
    expect(screen.getByText('No matching projects found')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(
      screen.getByRole('heading', { name: SAMPLE_VISION_PULSE_BLUEPRINT.title })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: `Delete ${SAMPLE_VISION_PULSE_BLUEPRINT.title}` })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onDelete).toHaveBeenCalledWith(SAMPLE_VISION_PULSE_BLUEPRINT.id);
  });

  it('validates AuthModal email, password, and supports Forgot Password mode', () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <AuthModal isOpen={true} onClose={vi.fn()} />
        </AuthProvider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid email address.');

    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    expect(screen.getByText('Reset Your Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send Reset Email' })).toBeInTheDocument();
  });
});
