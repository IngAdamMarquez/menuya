import { MenuExtractor, type Extraction } from '#extraction/menu_extractor'
import { recordedDraft } from '#extraction/recorded_draft'

/** La IA grabada: responde siempre lo mismo, sin red y sin coste. */
export class FakeMenuExtractor extends MenuExtractor {
  async extract(): Promise<Extraction> {
    return { draft: recordedDraft, model: 'fake', inputTokens: null, outputTokens: null }
  }
}
