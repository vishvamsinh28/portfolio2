import { cn } from "@/lib/utils";

/**
 * A project's app icon: the real favicon fetched from its live site, or a
 * letter tile in the project's accent when there isn't one.
 */
export function ProjectIcon({ project, color, className }) {
  if (project.icon) {
    return (
      <span
        aria-hidden
        className={cn(
          "block overflow-hidden rounded-[24%] bg-white",
          className,
        )}
      >
        <img
          src={project.icon}
          alt=""
          draggable={false}
          className="size-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      style={{
        background: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 55%, #000))`,
      }}
      className={cn(
        "flex items-center justify-center rounded-[24%] font-bold text-white",
        className,
      )}
    >
      {project.title[0]}
    </span>
  );
}
