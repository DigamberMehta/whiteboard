import React from "react";

/**
 * Generic icon-button used throughout the toolbar.
 */
export default function IconButton({
  icon,
  label,
  active = false,
  onClick,
  danger = false,
  size = "md",
  disabled = false,
  className = "",
}) {
  const sizeMap = {
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-base",
    lg: "w-12 h-12 text-lg",
  };

  return (
    <button
      data-tooltip={label}
      onClick={onClick}
      disabled={disabled}
      className={[
        "tooltip flex items-center justify-center rounded-xl transition-all duration-200 select-none",
        sizeMap[size],
        active
          ? "bg-blue-600 text-white tool-active"
          : danger
            ? "text-slate-400 hover:bg-red-500/20 hover:text-red-400"
            : "text-slate-400 hover:bg-slate-700/60 hover:text-slate-200",
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
        className,
      ].join(" ")}
    >
      {icon}
    </button>
  );
}
