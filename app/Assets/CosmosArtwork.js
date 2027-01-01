
const cosmosArtworkScript = document.currentScript?.src ||
  new URL('Assets/CosmosArtwork.js', window.parent.location.href).href;
const art = Object.fromEntries(
  Object.entries({"normal": "Cosmos/normal.webp", "happy": "Cosmos/happy.webp", "think": "Cosmos/think.webp"}).map(([mood, path]) => [mood, new URL(path, cosmosArtworkScript).href])
);
 const LOGO=`<image href="${art.normal}"/>`;
const animatedCosmos="<svg class=\"cat\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" role=\"img\" aria-label=\"Cosmos the tabby astronaut\"><image href=\"@@COSMOS@@\" width=\"100\" height=\"100\"/><g class=\"cosmosLids\" opacity=\"0\"><path d=\"M34 45 Q34 40.6 39 40.9 Q43.1 41 43.6 46.2 Q43.7 49.8 39 50 Q34.6 49.4 34 45Z\" fill=\"#9b795c\"/><path d=\"M56.3 46 Q57 42 61.5 41.8 Q66 42 66 47 Q65.5 50.8 61.2 51 Q56.8 50.6 56.3 46Z\" fill=\"#9b795c\"/><path d=\"M34 46 Q39 49 43.6 46 M56.3 47 Q61.3 50 66 46.8\" fill=\"none\" stroke=\"#382b29\" stroke-width=\".8\" stroke-linecap=\"round\"/></g></svg>".replace("@@COSMOS@@",art.happy);

window.AtlasExpeditionArt30=art;
