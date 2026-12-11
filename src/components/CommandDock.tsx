import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, Mic, X, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { UiEffectsState } from "../types";
import { CommandCategory, VOICE_COMMANDS, VoiceCommandItem } from "../lib/commands";

interface CommandDockProps {
  effects: UiEffectsState;
  colorMode: "dark" | "light";
  accentTextClass: string;
  onTriggerCommand: (phrase: string) => void;
  onResetAll: () => void;
}

const CATEGORY_TABS: Array<{ id: "all" | CommandCategory; label: string }> = [
  { id: "all", label: "All (22)" },
  { id: "atmosphere", label: "Atmosphere" },
  { id: "orb", label: "Orb & HUD" },
  { id: "celebrate", label: "Celebrate" },
  { id: "widgets", label: "Widgets" },
];

export const CommandDock: React.FC<CommandDockProps> = React.memo(({
  effects,
  colorMode,
  accentTextClass,
  onTriggerCommand,
  onResetAll,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<"all" | CommandCategory>("all");
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState<boolean>(false);

  const activeEffectItems = useMemo(
    () =>
      VOICE_COMMANDS.filter(
        (cmd) => cmd.id !== "theme" && cmd.isActive(effects, colorMode)
      ),
    [effects, colorMode]
  );
  const hasAnyNonThemeEffect = activeEffectItems.length > 0;

  const filteredCommands = useMemo(
    () =>
      selectedCategory === "all"
        ? VOICE_COMMANDS
        : VOICE_COMMANDS.filter((cmd) => cmd.category === selectedCategory),
    [selectedCategory]
  );

  const handleCommandClick = (cmd: VoiceCommandItem, closeMobileOnBurst = false) => {
    const active = cmd.isActive(effects, colorMode);
    if (active && cmd.offPhrase) {
      onTriggerCommand(cmd.offPhrase);
    } else {
      onTriggerCommand(cmd.speakPhrase);
    }
    if (closeMobileOnBurst && !cmd.offPhrase) {
      setIsMobileSheetOpen(false);
    }
  };

  return (
    <>
      {/* MOBILE COMPACT THUMB BAR (< md): Keeps sticky chrome <= 15% of mobile viewport */}
      <section
        aria-label="Mobile Voice Command Bar"
        className={`md:hidden relative z-30 border-t backdrop-blur-xl transition-colors safe-bottom ${
          colorMode === "dark"
            ? "border-zinc-800/90 bg-zinc-950/90 text-zinc-100"
            : "border-zinc-200/90 bg-white/94 text-zinc-900"
        }`}
      >
        <div className="px-3 pt-2 pb-1 flex items-center justify-between gap-2">
          {/* Active Modes Summary (Tap anywhere to open bottom sheet) */}
          <button
            type="button"
            onClick={() => setIsMobileSheetOpen(true)}
            className="flex items-center gap-2 min-w-0 flex-1 min-h-[44px] px-2 text-left cursor-pointer"
          >
            <Mic className={`w-4 h-4 shrink-0 ${accentTextClass}`} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold truncate">
                {activeEffectItems.length > 0
                  ? `${activeEffectItems.length} Active ${activeEffectItems.length === 1 ? "Mode" : "Modes"}`
                  : "Voice Commands"}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {colorMode === "dark" ? "Dark" : "Light"}
                {activeEffectItems.length > 0
                  ? ` · ${activeEffectItems.map((i) => i.label).join(" · ")}`
                  : " · Tap to browse all 22"}
              </div>
            </div>
          </button>

          {/* Quick Reset (Visible when effects are active) */}
          {hasAnyNonThemeEffect && (
            <button
              type="button"
              onClick={onResetAll}
              aria-label="Reset all active effects"
              title="Reset all active effects"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/10 active:scale-95 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0 cursor-pointer transition-transform"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {/* Open Commands Bottom Sheet Button */}
          <button
            type="button"
            onClick={() => setIsMobileSheetOpen(true)}
            aria-expanded={isMobileSheetOpen}
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform ${
              colorMode === "dark"
                ? "bg-zinc-900 border-zinc-700 text-zinc-100"
                : "bg-zinc-100 border-zinc-300 text-zinc-900"
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${accentTextClass}`} />
            <span>Commands</span>
            <ChevronUp className="w-4 h-4 opacity-70" />
          </button>
        </div>
      </section>

      {/* MOBILE NATIVE BOTTOM SHEET (< md) */}
      <AnimatePresence>
        {isMobileSheetOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileSheetOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className={`relative z-10 w-full max-h-[80dvh] rounded-t-3xl border-t flex flex-col shadow-2xl safe-bottom ${
                colorMode === "dark"
                  ? "bg-zinc-950 border-zinc-800 text-zinc-100"
                  : "bg-white border-zinc-200 text-zinc-900"
              }`}
            >
              {/* Drag Handle */}
              <div className="pt-3 pb-1 flex justify-center shrink-0">
                <div className="w-10 h-1.5 rounded-full bg-zinc-400/40" />
              </div>

              {/* Sheet Header */}
              <div className="px-4 pb-3 flex items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/80 shrink-0">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight">Voice & Tap Commands</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {colorMode === "dark" ? "Dark Mode" : "Light Mode"}
                    {activeEffectItems.length > 0
                      ? ` · ${activeEffectItems.map((i) => i.label).join(" · ")}`
                      : " · Speak any phrase or tap below"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasAnyNonThemeEffect && (
                    <button
                      type="button"
                      onClick={onResetAll}
                      className="min-h-[44px] px-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsMobileSheetOpen(false)}
                    aria-label="Close commands sheet"
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Category Tabs */}
              <div className="px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                {CATEGORY_TABS.map((tab) => {
                  const isSelected = selectedCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedCategory(tab.id)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        isSelected
                          ? colorMode === "dark"
                            ? "bg-zinc-800 border-zinc-600 text-white"
                            : "bg-zinc-900 border-zinc-900 text-white"
                          : colorMode === "dark"
                          ? "bg-zinc-900/60 border-zinc-800 text-zinc-400"
                          : "bg-zinc-100 border-zinc-200 text-zinc-600"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Thumb-Friendly Command Cards */}
              <div className="flex-1 overflow-y-auto px-4 pb-4 grid grid-cols-1 xs:grid-cols-2 gap-2.5">
                {filteredCommands.map((cmd) => {
                  const active = cmd.isActive(effects, colorMode);
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => handleCommandClick(cmd, true)}
                      className={`min-h-[56px] w-full text-left rounded-2xl border px-3.5 py-2.5 transition-all active:scale-[0.98] cursor-pointer flex items-center justify-between gap-2.5 ${
                        active
                          ? colorMode === "dark"
                            ? "bg-cyan-500/15 border-cyan-400/60 text-cyan-100"
                            : "bg-cyan-50 border-cyan-500/60 text-cyan-950"
                          : colorMode === "dark"
                          ? "bg-zinc-900/80 border-zinc-800 text-zinc-100"
                          : "bg-zinc-50 border-zinc-200 text-zinc-900"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          "{cmd.speakPhrase}"
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {active && cmd.offPhrase ? `Active · Tap to turn off` : cmd.label}
                        </div>
                      </div>
                      {active && (
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-500 dark:text-cyan-300 shrink-0">
                          ON
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DESKTOP COMMAND REFERENCE DOCK (md and up) */}
      <section
        aria-label="Voice Command Reference Dock"
        className={`hidden md:block relative z-30 border-t backdrop-blur-xl transition-colors safe-bottom ${
          colorMode === "dark"
            ? "border-zinc-800/90 bg-zinc-950/88 text-zinc-100"
            : "border-zinc-200/90 bg-white/92 text-zinc-900"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 py-2.5">
          {/* Top Row: Active Modes Readout + Category Filter + Expand/Reset Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            {/* Left: Clean unboxed metadata showing currently active modes */}
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <Mic className={`w-3.5 h-3.5 shrink-0 ${accentTextClass}`} />
              <span className="font-semibold whitespace-nowrap shrink-0">
                Speak or Tap Commands
              </span>
              <span className="opacity-35" aria-hidden="true">
                ·
              </span>
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 truncate">
                <span className="font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                  {colorMode === "dark" ? "Dark Mode" : "Light Mode"}
                </span>
                {activeEffectItems.map((item) => (
                  <React.Fragment key={item.id}>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold whitespace-nowrap ${accentTextClass}`}>
                      {item.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Right: Category Segmented Filter + Reset + Expand */}
            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`flex items-center p-0.5 rounded-lg border text-[11px] ${
                  colorMode === "dark"
                    ? "bg-zinc-900/90 border-zinc-800"
                    : "bg-zinc-100 border-zinc-200"
                }`}
              >
                {CATEGORY_TABS.map((tab) => {
                  const isSelected = selectedCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedCategory(tab.id)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? colorMode === "dark"
                            ? "bg-zinc-800 text-white shadow-xs"
                            : "bg-white text-zinc-900 shadow-xs"
                          : colorMode === "dark"
                          ? "text-zinc-400 hover:text-zinc-200"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {hasAnyNonThemeEffect && (
                <button
                  type="button"
                  onClick={onResetAll}
                  className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  title="Reset all active screen effects"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  colorMode === "dark"
                    ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    : "bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200/70 hover:text-zinc-900"
                }`}
                aria-expanded={isExpanded}
              >
                <span>{isExpanded ? "Compact" : "All Commands"}</span>
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Command Items: Horizontal Ribbon (Compact) OR Full Reference Grid (Expanded) */}
          <div
            className={
              isExpanded
                ? "grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 max-h-[38vh] overflow-y-auto pt-1 pb-1"
                : "flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
            }
          >
            {filteredCommands.map((cmd) => {
              const active = cmd.isActive(effects, colorMode);
              const displayPhrase = active && cmd.offPhrase ? cmd.offPhrase : cmd.speakPhrase;

              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => handleCommandClick(cmd)}
                  title={`Say "${displayPhrase}" or click to run`}
                  className={`group text-left rounded-xl border px-3 py-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isExpanded ? "w-full" : "shrink-0"
                  } ${
                    active
                      ? colorMode === "dark"
                        ? "bg-cyan-500/15 border-cyan-400/60 text-cyan-100 shadow-xs"
                        : "bg-cyan-50 border-cyan-500/60 text-cyan-950 shadow-xs"
                      : colorMode === "dark"
                      ? "bg-zinc-900/75 border-zinc-800/90 hover:border-zinc-600 text-zinc-200"
                      : "bg-zinc-50 border-zinc-200 hover:border-zinc-400 text-zinc-800"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      "{cmd.speakPhrase}"
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {active && cmd.offPhrase ? `Active · Say "${cmd.offPhrase}"` : cmd.label}
                    </div>
                  </div>
                  {active && (
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-500 dark:text-cyan-300 shrink-0">
                      ON
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
});

CommandDock.displayName = "CommandDock";

