export const DEFAULTS = {
  chapter_target_words: 3000,
  target_words: 300000,
  target_volumes: 1,
  words_tolerance: 0.1, // ±10%

  // Consistency check trigger interval (every N chapters)
  consistency_check_interval: 5,

  // Max retry attempts for LLM calls
  max_retries: 3,

  // Retry delay in ms (exponential backoff base)
  retry_delay_ms: 1000,

  // Supported export formats
  export_formats: ["txt", "md"] as const,

  // Default pipeline stages in order
  pipeline_stages: [
    "genre_analysis",
    "architecture",
    "style",
    "art_design",
    "narrative_weave",
    "world",
    "characters",
    "story",
    "chapters",
    "editor",
    "consistency",
  ] as const,
} as const;
