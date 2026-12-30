import type { MenuDraft } from '#extraction/menu_draft'

/** Un archivo de la carta, ya validado y guardado en disco. */
export interface StoredFile {
  path: string
  mimeType: string
}

export interface Extraction {
  draft: MenuDraft
  model: string
  inputTokens: number | null
  outputTokens: number | null
}

/**
 * El puerto hacia la IA: convierte la carta en un borrador. `MENU_EXTRACTOR` elige el adaptador
 * (ver providers/extraction_provider.ts).
 */
export abstract class MenuExtractor {
  /** @throws {ExtractionError} si no hay borrador. */
  abstract extract(files: StoredFile[]): Promise<Extraction>
}

/** La IA no dio un borrador. El motivo va en `cause`, para el registro del servidor. */
export class ExtractionError extends Error {
  constructor(
    readonly code: 'extraction_failed' | 'timeout',
    options?: ErrorOptions
  ) {
    super(code, options)
  }
}
