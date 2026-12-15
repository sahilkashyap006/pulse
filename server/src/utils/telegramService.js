
const TELEGRAM_API_URL = "https://api.telegram.org";

async function sendTelegramMessage(chatId, message) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  if (!botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is missing from environment variables");
  }

  if (!chatId) {
    throw new Error("Telegram chat ID is required");
  }

  const response = await fetch(
    `${TELEGRAM_API_URL}/bot${botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(
      data.description || "Failed to send Telegram message"
    );
  }

  return data.result;
}

module.exports = sendTelegramMessage;
