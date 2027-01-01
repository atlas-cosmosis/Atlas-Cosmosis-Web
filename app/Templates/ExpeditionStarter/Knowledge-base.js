window.ATLAS_KNOWLEDGE = window.ATLAS_KNOWLEDGE || {};
window.ATLAS_KNOWLEDGE['DEMO101:base:2027'] = {
  "id": "DEMO101:base:2027",
  "code": "DEMO101",
  "title": "Starter Expedition",
  "edition": "base",
  "total": 1,
  "year": 2027,
  "saveKey": "atlas_demo101_base",
  "systemId": "DEMO101",
  "systemName": "Demo System",
  "version": "1.0.0",
  "planets": [
    {
      "id": "p01",
      "name": "Primus",
      "description": "Foundational concepts for your custom expedition.",
      "color": "#38bdf8"
    }
  ],
  "pages": {
    "demo101-01-01": {
      "id": "demo101-01-01",
      "planetId": "p01",
      "title": "First Principle",
      "sub": "Core concept overview",
      "body": "Replace this body copy with clear, concise curriculum prose.",
      "term": "Core Principle",
      "meaning": "A foundational rule that anchors the rest of the expedition.",
      "example": "A concrete real-world example illustrating the concept.",
      "task": "Which option correctly describes the Core Principle?",
      "options": [
        "A foundational rule that anchors the rest of the expedition",
        "An unrelated side note",
        "A temporary visual placeholder",
        "An optional bonus shortcut"
      ],
      "answer": 0,
      "why": "Numeric answer indices (0 to 3) ensure reliable quiz grading across all readers.",
      "diagnostic": {
        "prompt": "What format must every quiz answer use in Atlas Cosmosis?",
        "options": [
          "A numeric 0-based index matching options",
          "A free-text sentence",
          "A boolean flag",
          "A hex colour string"
        ],
        "answer": 0
      }
    }
  },
  "bank": [
    {
      "pageId": "demo101-01-01",
      "term": "Core Principle",
      "meaning": "A foundational rule that anchors the rest of the expedition.",
      "skill": "p01"
    }
  ],
  "customGames": [
    {
      "id": "DEMO101:starter-game",
      "title": "Starter Simulation",
      "path": "Expeditions/DEMO101/Exclusive/starter-game.html",
      "artwork": "Assets/Arcade/demo-starter-game.webp",
      "description": "Interactive starter exclusive wired to GameBridge and ExclusiveGameShell."
    }
  ]
};
