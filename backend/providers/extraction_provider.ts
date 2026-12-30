import { MenuExtractor } from '#extraction/menu_extractor'
import env from '#start/env'
import type { ApplicationService } from '@adonisjs/core/types'

/** Elige quién lee las cartas según `MENU_EXTRACTOR`. */
export default class ExtractionProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton(MenuExtractor, async () => {
      if (env.get('MENU_EXTRACTOR') === 'fake') {
        const { FakeMenuExtractor } = await import('#extraction/fake_menu_extractor')
        return new FakeMenuExtractor()
      }
      const { default: Anthropic } = await import('@anthropic-ai/sdk')
      const { ClaudeMenuExtractor } = await import('#extraction/claude_menu_extractor')
      const apiKey = env.get('ANTHROPIC_API_KEY')?.release()
      return new ClaudeMenuExtractor(new Anthropic({ apiKey }))
    })
  }
}
