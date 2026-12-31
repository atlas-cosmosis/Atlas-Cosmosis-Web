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
        "size": 145664,
        "sha256": "13083fb7dc8774776e83933124e8a81d24576c7edeee8e9890da08cf001428c7"
      },
      "Hardmode.html": {
        "size": 146619,
        "sha256": "fb5aee9215b3ae2031cc74ce12d466331dd97a3b6412550ee2222515a5ddc22a"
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
        "sha256": "df326fac9105ca462f3db5bd53b6439d8be5fbd94846b2901bab36bf635a4d93"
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
    "manifest": "f69c8049c1cb2d1c8cdb0ceff31e1f6696a8286659db72f0671d8466c4875fc8",
    "sha256": "ff39d87e575e78abb3e045c3249eb80900b45f2ede0a47689ea2dcab64099611",
    "size": 3459455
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
    "manifest": "98132508e98de42c2eec2ca39c972c855c466fb29963f7bd9dc1b98f5c71f1c0",
    "sha256": "33ab02e1419e7768f360e07ef2aa2a2e437676be2ff8f90a661b281a6383a46f",
    "size": 2626948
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
