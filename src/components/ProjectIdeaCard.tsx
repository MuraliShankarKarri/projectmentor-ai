import { ArrowRight, Bookmark, BookmarkCheck } from 'lucide-react';
import type { ProjectIdea } from '../types/project';

interface ProjectIdeaCardProps {
  project: ProjectIdea;
  isSaved: boolean;
  isSaving?: boolean;
  onToggleSave: (project: ProjectIdea) => void;
  onInspect: (project: ProjectIdea) => void;
}

export function ProjectIdeaCard({
  project,
  isSaved,
  isSaving = false,
  onToggleSave,
  onInspect,
}: ProjectIdeaCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-5 transition-colors hover:border-[#AFAEA2]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="rounded bg-[#1B1E4A] px-2 py-0.5 font-medium text-white">
              {project.domain}
            </span>
            <span className="rounded border border-[#E5E3DA] bg-[#F7F6F1] px-2 py-0.5 text-[#686979]">
              {project.difficulty}
            </span>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => onToggleSave(project)}
            aria-label={isSaved ? 'Saved in My Projects' : 'Save project'}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              isSaved
                ? 'border-[#D21319] bg-[#D21319]/5 text-[#D21319]'
                : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:bg-[#EFEEE8]'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>

        <h3 className="font-display mt-3 text-base font-bold leading-snug text-[#1B1E4A]">
          {project.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#686979]">
          {project.description}
        </p>

        {/* Feasibility Mini Bars */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-3">
          <div>
            <div className="flex justify-between text-[11px] text-[#686979]">
              <span>Skill Match</span>
              <span className="font-mono font-semibold text-[#1B1E4A]">
                {project.feasibility.skillMatch}%
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E5E3DA]">
              <div
                className="h-full bg-[#1B1E4A]"
                style={{ width: `${project.feasibility.skillMatch}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-[#686979]">
              <span>Time Fit</span>
              <span className="font-mono font-semibold text-[#1B1E4A]">
                {project.feasibility.timeFeasibility}%
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E5E3DA]">
              <div
                className="h-full bg-[#D21319]"
                style={{ width: `${project.feasibility.timeFeasibility}%` }}
              />
            </div>
          </div>
        </div>

        {/* Tech stack */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.technologyStack.slice(0, 5).map((tech) => (
            <span
              key={tech}
              className="rounded border border-[#E5E3DA] bg-[#EFEEE8] px-2 py-0.5 font-mono text-[11px] text-[#1B1E4A]"
            >
              {tech}
            </span>
          ))}
          {project.technologyStack.length > 5 && (
            <span className="rounded bg-[#F7F6F1] px-2 py-0.5 font-mono text-[11px] text-[#686979]">
              +{project.technologyStack.length - 5}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E5E3DA] pt-4">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#686979]">
          <span>{project.timeline}</span>
          <span>·</span>
          <span>{project.modules.length || 3} modules</span>
        </div>

        <button
          type="button"
          onClick={() => onInspect(project)}
          className="pm-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
        >
          Inspect Blueprint
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
