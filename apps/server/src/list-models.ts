import * as dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

async function run() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("API Key not found in environment.");
    process.exit(1);
  }

  try {
    console.log("Fetching models...");
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.error("API Error:", JSON.stringify(data.error, null, 2));
      process.exit(1);
    }

    console.log("Available models:");
    if (data.models) {
      data.models.forEach((m: any) => {
        console.log(`- ${m.name} (supports: ${m.supportedGenerationMethods.join(", ")})`);
      });
    } else {
      console.log("No models returned.");
    }
    process.exit(0);
  } catch (err) {
    console.error("Fetch error:", err);
    process.exit(1);
  }
}
run();
