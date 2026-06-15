const express = require('express');
const cors = require('cors');
const { InferenceClient } = require('@huggingface/inference');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// --- HUGGING FACE CLIENT SETUP ---
const client = new InferenceClient(process.env.HF_TOKEN);

/** 
 * MODEL CONFIGURATION
 * Primary: Gemma 3 27B via Featherless (Cutting edge Latvian reasoning)
 * Fallback: Llama 3.1 70B (Heavyweight stability)
 */
const PRIMARY_MODEL = "google/gemma-3-27b-it:featherless-ai"; 
const FALLBACK_MODEL = "meta-llama/Llama-3.1-70B-Instruct";

// --- BRIKMAŅU DZIMTA DATABASE ---
// In-memory store for the event. For permanent storage, connect MongoDB Atlas.
let familyData = {
  members: [
    { id: "B001", name: "Jānis", branch: "Galvenā", isVIP: true },
    { id: "B002", name: "Ilvars", branch: "Ziemeļu", isVIP: false },
    { id: "B003", name: "Ilva", branch: "Ziemeļu", isVIP: false },
    { id: "B004", name: "Gunta", branch: "Dienvidu", isVIP: true },
    { id: "B005", name: "Diāna", branch: "Austrumu", isVIP: false },
    { id: "B006", name: "Anete", branch: "Austrumu", isVIP: false },
    { id: "B007", name: "Teo", branch: "Jaunais zariņš", isVIP: false },
    { id: "B008", name: "Klāvs", branch: "Ziemeļu", isVIP: false },
    { id: "B009", name: "Šarlote", branch: "Ziemeļu", isVIP: false },
    { id: "B010", name: "Tamāra", branch: "Dienvidu", isVIP: false },
    { id: "B011", name: "Maija", branch: "Galvenā", isVIP: false },
    { id: "B012", name: "Aigars", branch: "Austrumu", isVIP: false },
    { id: "B013", name: "Raitis", branch: "Ziemeļu", isVIP: false },
    { id: "B014", name: "Laila", branch: "Dienvidu", isVIP: false },
    { id: "B015", name: "Ilze", branch: "Galvenā", isVIP: false },
    { id: "B016", name: "Raimonds", branch: "Ziemeļu", isVIP: false },
    { id: "B017", name: "Skaidrīte", branch: "Dienvidu", isVIP: false },
    { id: "B018", name: "Margita", branch: "Austrumu", isVIP: false },
    { id: "B019", name: "Aivars", branch: "Galvenā", isVIP: false },
    { id: "B020", name: "Dagnis", branch: "Ziemeļu", isVIP: false },
    { id: "B021", name: "Kristīne", branch: "Dienvidu", isVIP: false },
    { id: "B022", name: "Viola", branch: "Austrumu", isVIP: false },
    { id: "B023", name: "Evija", branch: "Jaunais zariņš", isVIP: false },
    { id: "B024", name: "Juris", branch: "Galvenā", isVIP: false },
    { id: "B025", name: "Maija", branch: "Dienvidu", isVIP: false },
    { id: "B026", name: "Inta", branch: "Ziemeļu", isVIP: false },
    { id: "B027", name: "Agnija", branch: "Austrumu", isVIP: false },
    { id: "B028", name: "Amanda", branch: "Jaunais zariņš", isVIP: false },
    { id: "B029", name: "Kārlis", branch: "Galvenā", isVIP: false },
  ],
  gameState: {
    currentQuestion: null,
    isActive: false,
    leaderboard: {}
  }
};

// --- AI ENGINE WRAPPER ---

async function callChatAI(systemRole, userContent, model) {
  try {
    const chatCompletion = await client.chatCompletion({
      model: model,
      messages: [
        { role: "system", content: systemRole },
        { role: "user", content: userContent },
      ],
      max_tokens: 800,
      temperature: 0.7,
    });
    return chatCompletion.choices[0].message.content;
  } catch (error) {
    console.error(`AI Model ${model} Error:`, error.message);
    throw error;
  }
}

// --- ROUTES ---

/**
 * 1. AI Historian: "Princese" (The Guardian Spirit Cat)
 * Responds to general questions about family members.
 */
app.post('/api/historian', async (req, res) => {
  const { question, memberName } = req.body;

  const systemPrompt = `Tu esi "Princese" - mīļākā un jaukākā kaķenīte, kura reiz dzīvoja Latvijā Gaujienas pagastā, Vītolu dārza mājā ar saviem cilvēkiem. 
  Tu tagad esi dzimtas sargātāja no "Debesu kaķu paradīzes". 
  Tavs stils ir:
  - Ļoti mīļš, nedaudz rotaļīgs un nedaudz palaidnīgs un neatkarīgs.
  - Tu runā kā kaķis, kas mīl savus cilvēkus: izmanto vārdus kā "murr", "mjau", "mīļie cilvēki".
  - Tu zini visu par Brikmaņu dzimtas vēsturi, jo tu visu novēroji no sava mīkstā stūrīša un zini, kas vienmēr notiek apkārt.
  - Tavs mērķis ir atgādināt tuviniekiem un viņu radiniekiem par mīlestību, siltumu un to, ka mīļie, kuri devušies tālāk, joprojām ir viņu sirdīs un atmiņās.
  ATBILDĒM JĀBŪT TIKAI LATVIEŠU VALODĀ.`;
  
  const userPrompt = `Brikmaņu dzimtas pārstāvis jautā par ${memberName}: "${question}". 
  Atbildi viņam kā Princese, izmantojot savu mīļo, murrājošo kaķa stilu.`;

  try {
    const answer = await callChatAI(systemPrompt, userPrompt, PRIMARY_MODEL);
    res.json({ answer, engine: "Gemma-3-27B" });
  } catch (err) {
    try {
      const answer = await callChatAI(systemPrompt, userPrompt, FALLBACK_MODEL);
      res.json({ answer, engine: "Llama-3.1-70B" });
    } catch (fallbackErr) {
      res.status(500).json({ error: "Princese šobrīd guļ un sapņo par zivīm! Lūdzu, mēģini vēlreiz." });
    }
  }
});

/**
 * 2. Princess Hint: Help for the Quiz
 * Provides a a subtle hint without giving the answer.
 */
app.post('/api/princess-hint', async (req, res) => {
  const { question, answer } = req.body;

  const systemPrompt = `Tu esi "Princese" - mīļākā un jaukākā kaķenīte. 
  Sastādi mīļu, bet slepenu hintu (pavedienu), kas palīdzēs atbildēt uz jautājumu, bet NEASAKI pašu atbildi.
  Izmanto frāzes kā "Mana kaķa intuīcija saka...", "Skaties uzmanīgāk uz...".
  ATBILDEI JĀBŪT TIKAI LATVIEŠU VALODĀ.`;
  
  const userPrompt = `Jautājums: "${question}". Pareizā atbilde ir: "${answer}". 
  Izveido mīļu, murrājošo pavedienu, kas varētu sniegt pavedienu speļes spēlētājam kurš cenšas uzminēt atbildi uz jautājumu!`;

  try {
    const hint = await callChatAI(systemPrompt, userPrompt, PRIMARY_MODEL);
    res.json({ hint });
  } catch (err) {
    try {
      const hint = await callChatAI(systemPrompt, userPrompt, FALLBACK_MODEL);
      res.json({ hint });
    } catch (e) {
      res.status(500).json({ error: "Princesei šobrīd nav ideju! *murr*" });
    }
  }
});

/**
 * 3. Digital Passport: Verification
 */
app.post('/api/passport/verify', (req, res) => {
  const { passportId } = req.body;
  const member = familyData.members.find(m => m.id === passportId);
  member ? res.json({ verified: true, member }) : res.status(404).json({ verified: false });
});

/**
 * 4. Digital Passport: Create Guest Pass
 * For partners/unknown guests.
 */
app.post('/api/passport/create', (req, res) => {
  const { name, branch, isVIP } = req.body;
  if (!name) return res.status(400).json({ error: "Lūdzu, ievadi vārdu!" });

  const tempId = `G-${Math.floor(10000 + Math.random() * 90000)}`;
  const newMember = {
    id: tempId,
    name: name,
    branch: branch || "Viesu zariņš",
    isVIP: isVIP || false,
    isTemporary: true
  };
  familyData.members.push(newMember);
  res.json({ message: "Pase veiksmīgi izveidota!", member: newMember });
});

/**
 * 5. Game Engine: State & Control
 */
app.get('/api/game/state', (req, res) => res.json(familyData.gameState));

app.post('/api/game/control', (req, res) => {
  const { question, options, correctAnswer, isActive } = req.body;
  familyData.gameState.currentQuestion = { question, options, correctAnswer };
  familyData.gameState.isActive = isActive;
  res.json({ status: "Sistēma atjaunināta!", state: familyData.gameState });
});

/**
 * 6. Admin: AI Tree Validation
 */
app.post('/api/admin/validate-tree', async (req, res) => {
  const { importedList, masterList } = req.body;
  const results = [];

  for (let person of importedList) {
    const match = masterList.find(m => m.name.toLowerCase() === person.name.toLowerCase());
    if (!match) {
      const prompt = `Sarakstā ir vārdi: ${masterList.map(m => m.name).join(", ")}. 
      Vai vārds "${person.name}" varētu būt viens no šiem, bet ar kļūdu? 
      Atbilde tikai: "JĀ" vai "NĒ".`;
      try {
        const aiCheck = await callChatAI("Tu esi datu analīzes eksperts.", prompt, FALLBACK_MODEL);
        results.push({ name: person.name, status: aiCheck.includes("JĀ") ? "Iespējams dublējums" : "Jauna persona" });
      } catch (e) {
        results.push({ name: person.name, status: "Kļūda" });
      }
    }
  }
  res.json(results);
});

// --- START SERVER ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✨ Brikmaņu Dzimtas Server (Princess & Gemma 3 Edition) live on port ${PORT}`);
});
