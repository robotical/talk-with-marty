import { OpenAILLMProvider } from './llm/openai-llm-provider';
import { SwissAIApertusLLMProvider } from './llm/swiss-ai-llm-provider';

// Load .env when present (optional dependency)
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const dotenv = require('dotenv');
  dotenv.config();
} catch (err) {
  // dotenv not installed — that's fine, environment variables can be set externally
}

async function main() {
  const llmProviderName = process.env.MARTY_LLM_PROVIDER?.toLowerCase();

  const openaiKey = process.env.OPENAI_API_KEY;
  const swissKey =
    process.env.SWISS_AI_API_KEY ||
    process.env.HUGGINGFACE_API_KEY ||
    process.env.HUGGINGFACEHUB_API_TOKEN ||
    process.env.HF_TOKEN;

  const llm = llmProviderName === 'swiss-ai'
    ? new SwissAIApertusLLMProvider({ apiKey: swissKey ?? undefined })
    : new OpenAILLMProvider({ apiKey: openaiKey });
  await llm.configure({ personality: { name: 'Marty' }, behavior: '' });

  const resp = await llm.generateResponse({
    message: 'Hello world',
    settings: { personality: { name: 'Marty' } },
    conversationHistory: []
  } as any);

  console.log('LLM response:', resp.text);
}

main().catch(err => {
  console.error(err);
});
