const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const rawText = fs.readFileSync(path.join(__dirname, 'data.txt'), 'utf-8');

const lines = rawText.split(/\r?\n/);

let currentLetter = null;
const allEntries = {};
let letterCount = {};

for (const line of lines) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  
  // Check for letter header like "A 1. abandon..." or "B 282. bachelor..."
  const letterHeaderMatch = trimmed.match(/^([A-Z])\s+\d+\./);
  if (letterHeaderMatch) {
    let detectedLetter = letterHeaderMatch[1];
    
    // Fix the data.txt typo: second "G" header should be "H"
    // H section starts with word #1453 "habit"
    if (detectedLetter === 'G' && trimmed.includes('habit')) {
      detectedLetter = 'H';
    }
    
    currentLetter = detectedLetter;
    if (!allEntries[currentLetter]) allEntries[currentLetter] = [];
  }
  
  // Also check for standalone letter header
  const standaloneLetter = trimmed.match(/^([A-Z])$/);
  if (standaloneLetter) {
    currentLetter = standaloneLetter[1];
    if (!allEntries[currentLetter]) allEntries[currentLetter] = [];
    continue;
  }
  
  if (!currentLetter) continue;
  
  // Extract word entries from this line
  const entries = trimmed.split(/(?=\d+\.\s)/);
  
  for (const entry of entries) {
    const entryMatch = entry.match(/(\d+)\.\s+([A-Za-z][A-Za-z\-'\.]*(?:[\s\-][A-Za-z\-'\.]+)?)\s+(v|n|a|ad|prep|conj|aux|pron|Ph|ph)\s+(.*)/);
    if (entryMatch) {
      const word = entryMatch[2].trim();
      let meaning = entryMatch[4].trim();
      
      // Clean meaning: remove trailing numbered entries
      meaning = meaning.replace(/\s+\d+\.\s.*$/, '');
      
      if (word.length < 2 && word !== 'a') continue;
      
      allEntries[currentLetter].push({ word, meaning });
    }
  }
}

// Clean meanings
function cleanMeaning(meaning) {
  let cleaned = meaning;
  cleaned = cleaned.replace(/\s*[a-zA-Z].*$/, '');
  cleaned = cleaned.replace(/[\s；，、]+$/, '');
  if (!cleaned || cleaned.length < 1) return meaning.replace(/[\s]+$/, '');
  return cleaned;
}

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let totalWords = 0;

for (const [ltr, words] of Object.entries(allEntries).sort()) {
  const seen = new Set();
  const uniqueWords = [];
  
  for (const w of words) {
    const key = w.word.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      const cleaned = cleanMeaning(w.meaning);
      if (cleaned.length >= 1) {
        uniqueWords.push({
          word: w.word.charAt(0).toUpperCase() + w.word.slice(1),
          meaning: cleaned
        });
      }
    }
  }
  
  const jsonData = {
    letter: ltr,
    vocabulary: uniqueWords
  };
  
  const filePath = path.join(dataDir, `${ltr}.json`);
  fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2), 'utf-8');
  console.log(`${ltr}: ${uniqueWords.length} words -> ${filePath}`);
  totalWords += uniqueWords.length;
}

console.log(`\nTotal: ${totalWords} words across ${Object.keys(allEntries).length} letters`);
