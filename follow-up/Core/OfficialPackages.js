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
        "sha256": "715f287ac814f8026fcf7bc50647152feee0c858cbaaeca1d57fb481942b0824"
      },
      "Exclusive/fragment-run.html": {
        "size": 60042,
        "sha256": "997438d056134593e2d202b43483892f0386950bfc9859cbaac1f4eb2c4d361d"
      },
      "Exclusive/orbit-navigator.html": {
        "size": 54931,
        "sha256": "7b8c5d2a1e2b94f0e56f1bbf40d1c32ad557e165869848f62255fce6f9c48168"
      },
      "Expedition.html": {
        "size": 145718,
        "sha256": "8c68122247f10b1b06f6192723740298d984c0fe3704440fb5462377619cdfa2"
      },
      "Hardmode.html": {
        "size": 146673,
        "sha256": "529f9b7b4d8ba1ba88c060fe5088ab2ea590a99128f4fc431009990d71d54b35"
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
        "sha256": "75c9c4bed2d98550f18aa6022fcca1698a6cc6ea20f42901ce0b3388fafab7f5"
      }
    },
    "format": "atlas-expedition-2"
  }
};

// Verified official downloads from the candidate Station catalogue.
const APPROVED_OFFICIAL_ZIPS = Object.freeze({
  "ANAT101": {
    "manifest": "f6b93daae16b260f918768ef6f6c1386bf03e0481172cc44ef147f4f17427d29",
    "sha256": "51283968a0a574ba95e7829a368ae75f6bee180dd1c077f87281e7b57945a23c",
    "size": 47084920
  },
  "ASTR101": {
    "manifest": "1b3b47a7572e198f1cea22e552890ab4c7e6980e933f9458a278737bf979e96d",
    "sha256": "a8e2a9da5045863e5931d6312e0cd874b4e0de1f135939a1359c0b383a667c34",
    "size": 1760370
  },
  "DINO101": {
    "manifest": "ed9f17de4ef84e4c5395248d98fce09f450883ec826e62fe888369ed4ff8ebe1",
    "sha256": "41bacba246c1a0212f755c42479fdd0eb4cd50e993bb84087cf0d4958087b1e4",
    "size": 3466673
  },
  "ECOL101": {
    "manifest": "8001fcef0702abc82d4a53f899b03925e37f32fec1191e012815905ca9441b17",
    "sha256": "972db2e3f9ed2590b49ec6681ad99f52245418646da8fea630197c82031b0b4c",
    "size": 473242
  },
  "ENVR111": {
    "manifest": "7056f4e6f0dd01c8456b87d1d32332b018098b2ec78e86a4e1bedcc7c5d58d93",
    "sha256": "4b86c9457eaedd5bfeca18ac8f6bcc1ecf681660249c82d7fedcdade29adbe8c",
    "size": 960830
  },
  "GEO101": {
    "manifest": "c165eba1d943ae406fbc77ccbfbceb45dd5dd9ff2948ba9a98e359a5ad8a99c0",
    "sha256": "6966363793d2b0d744819d09f3ee90bcaef45af88d6a58a91279e8fe4366e24b",
    "size": 1518468
  },
  "HYDR311": {
    "manifest": "999c04ebed432fdc508cd76a95df9c752f70fc862b006bb8b232e6fe0ed8c772",
    "sha256": "cf07a74e303a050e03be6bda8d01b033119b6998af358881c3adf1088eeb57c8",
    "size": 597203
  },
  "INFR237": {
    "manifest": "6d8e050a2a5509f63b799f4308ff9c65f6c49cf7ac1d794d6552e9226ba1eb5e",
    "sha256": "8cfd5e5ef16efc69409f2433921ebd1214b20a35b71d9cf8230534dd51adfe6d",
    "size": 2629392
  },
  "MEDI101": {
    "manifest": "e7f603793372f6c0cadf73d11a472bc69137f9f278e6fe809787587b4ef55787",
    "sha256": "5d73c8f483252b17a4e217a199793e7f3fe31a9abf2c601c94b5802a235280f5",
    "size": 3853072
  },
  "PLAN121": {
    "manifest": "fb88aaca327b20b91c14bb2d9af1bccde2d788d1df91349e1305f66a66b91a99",
    "sha256": "2910409854a936280fa7c2c977b0113c82a44b1e0fdd7c5c10cfb7438cfc3b46",
    "size": 404640
  }
});
