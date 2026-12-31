const OFFICIAL_PACKAGES = {
  "ATLAS101": {
    "id": "ATLAS101",
    "directory": "ATLAS101",
    "version": "4.4.2",
    "schemaVersion": 2,
    "kind": "official",
    "editions": [
      {
        "id": "ATLAS101:base:2027",
        "entry": "Expedition.html",
        "index": "Knowledge-base.js",
        "lessons": 6
      },
      {
        "id": "ATLAS101:hardmode:2027",
        "entry": "Hardmode.html",
        "index": "Knowledge-hardmode.js",
        "lessons": 6
      }
    ],
    "files": {
      "Exclusive/flight-news.html": {
        "size": 230870,
        "sha256": "546597503b8d8ea6b00f804b350fca593f9d2be48a90ab2bddea71f9e6b42391"
      },
      "Exclusive/fragment-run.html": {
        "size": 64428,
        "sha256": "43f3ce8f1abf65b19256713b4b8433a6414489be06e8d2a4de76273d5e21f262"
      },
      "Exclusive/orbit-navigator.html": {
        "size": 59487,
        "sha256": "ffee46e419c764c34adc204d1f0cda3b6b84a06becbf49605231a2f244151b10"
      },
      "Expedition.html": {
        "size": 145822,
        "sha256": "6c9c43798fd1d05a2328bc9ba158b83b1fbafc73f11bd8141fc5237999502398"
      },
      "Hardmode.html": {
        "size": 146777,
        "sha256": "8c04c114b8ffeb369810e065fe8b58e0146243a3477f6d1d32541a41121ba062"
      },
      "Knowledge-base.js": {
        "size": 52580,
        "sha256": "4c536ecc99ba549a6966fbddc6acb1bbb9efade56487f12a3bf5a52081485447"
      },
      "Knowledge-hardmode.js": {
        "size": 52918,
        "sha256": "f86806564a0fe251a64870bd105ae90b7c8c163e41437b10eb061c6bff40897e"
      },
      "README.md": {
        "size": 289,
        "sha256": "518cdb3cb8a7b5a869ff763157c4c2e104817934cf54f3273d90a53480bc134b"
      },
      "Package.json": {
        "size": 1592,
        "sha256": "1e779172e2b898c004f1012df14326cafe6bec148d7faeb74f819ddded592517"
      }
    },
    "format": "atlas-expedition-2"
  }
};

// Verified official downloads from the candidate Station catalogue.
const APPROVED_OFFICIAL_ZIPS = Object.freeze({
  "ANAT101": {
    "manifest": "7a2010fc2e906ba77c52db99557f39c537621ab103bb7cb8645afab67282a5fa",
    "sha256": "fba130f048652d848bc88f49281d616001fe820eb765d3a9a12ab93aba7f9954",
    "size": 47087294
  },
  "ASTR101": {
    "manifest": "463afcc05cadecdd4c7204a0e9979f0b213d4911a324d0cf069ea510e448a4fd",
    "sha256": "6c0aa79ad79a577434ee25c7b8573f56c856faa9c72d3a37b66b8032cd48501f",
    "size": 1760145
  },
  "DINO101": {
    "manifest": "efb532acb3724d1aa1771ba5f71f860d033ca17df6e6a945889f7c2f7ed9c93b",
    "sha256": "476f40f208761d36f484a566dba632374e748ef96683173fadec7d576d4f3208",
    "size": 3494662
  },
  "ECOL101": {
    "manifest": "f189c3659a8b768cac227a58a23f3b9a0ab636b02c32045b53904b7d79c740a9",
    "sha256": "830ecb76d127bbec19cdb64034f48bcfc686024bfe1eae70e355d05416307b5b",
    "size": 473063
  },
  "ENVR111": {
    "manifest": "806356778d9153c073a238d469168b0c3ab52c2c5dd516ec98d3b7611961e66e",
    "sha256": "9f812e183a038a9844d2cce1aa4e0bf4ab4ff006f23fa24713f68e8c91c59991",
    "size": 960658
  },
  "GEO101": {
    "manifest": "92882370549790cd3b97523911c29a2671d3a041ea351420b1d3dcb033eaa763",
    "sha256": "accb846c9d6d79fc02764829bf17a3f55f941b10cf9f63ef11bf878614e8260f",
    "size": 1513721
  },
  "HYDR311": {
    "manifest": "e806485825ec362c45dbd05df789ad7d63a4dae2df569ace70830f1433d157f1",
    "sha256": "6b79afc132a9fd535b5867b227c9962b5148de4063516f462fd8034f148bb9f7",
    "size": 596888
  },
  "INFR237": {
    "manifest": "6209384223ce6733d25924b4c96744c23aaee591db233258383bf391e70508be",
    "sha256": "204991c351948bb495a2df5b62d26565c8bf0a2ce088b421ce251480ed5fa199",
    "size": 2626862
  },
  "MEDI101": {
    "manifest": "7158d08489cc1ded17a12e8db30578713ff2d25eb840a4bde8c7d803ca8ed8a4",
    "sha256": "e89324f503e2bcd90eafefe32bb2f72bbd1803aa166749e1fe8e8d9f2563d27b",
    "size": 3852648
  },
  "PLAN121": {
    "manifest": "50f07f8c787dfa90007fdaee01a5c0b7cb1d1159c90844e35a7242986ccd3dc6",
    "sha256": "996844d781cb5bce0176b4b9c37c0ad0cdac38226b7d126cd84474eef8717bbd",
    "size": 404407
  }
});
