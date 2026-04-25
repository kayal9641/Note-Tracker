import Groq from 'groq-sdk';

let groqClient: Groq | null = null;

export function getGroq(): Groq {
  if (!groqClient) {
    const apiKey = (import.meta as any).env?.VITE_GROQ_API_KEY || (process as any).env?.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY environment variable is required');
    }
    groqClient = new Groq({ apiKey, dangerouslyAllowBrowser: true });
  }
  return groqClient;
}

export async function chatWithGroq(message: string) {
  try {
    const groq = getGroq();
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: message }],
      model: 'llama3-8b-8192',
    });
    return chatCompletion.choices[0].message.content;
  } catch (error) {
    console.error('Groq Error:', error);
    throw error;
  }
}
