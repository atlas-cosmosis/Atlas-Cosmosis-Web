/* Additional authored reports and field records. Locations follow the expedition map. */
(function(root){
  const reports=[
    ['Gaia','Earth systems desk','A connected planet','After a wildfire, ash enters a reservoir following rain. The reservoir becomes more turbid.','Which connection does the report show?','Land disturbance affects water quality','The atmosphere has stopped circulating','The reservoir created the wildfire','Runoff can transport ash and sediment into water bodies.','water'],
    ['Atmos','Air bureau','A lower reading','Two stations measure the same pollutant. One sits beside a busy road and the other is upwind in a park.','Which comparison is justified?','The roadside station recorded a local concentration','Both stations measure every city resident’s exposure','The park reading proves the road has no emissions','Location and wind influence measured concentrations.','air'],
    ['Thermos','Climate desk','Night-time heat','A city station remains warmer than a nearby rural station overnight after a clear day.','Which explanation fits the evidence?','Urban materials release stored heat at night','The station proves every day is hotter than every rural day','The Sun is shining on the city all night','Heat stored in built surfaces can contribute to an urban heat island.','heat'],
    ['Hydra','Water bureau','A river after rain','A river gauge records rising discharge after heavy rain upstream. The local rain gauge remains dry.','Which explanation should lead the report?','Upstream runoff can reach the gauge later','A dry local gauge rules out a river rise','The river must be receiving seawater','A catchment connects upstream rainfall to downstream flow.','water'],
    ['Bios','Field bureau','Camera trap returns','A camera records a nocturnal animal on three nights in a restored woodland. No cameras operate in the neighbouring woodland.','What can the camera record establish?','The species was detected in the restored woodland','The species is absent from the neighbouring woodland','The population has tripled','Detections establish presence at the sampled site. Abundance needs additional evidence.','forest'],
    ['Extinction','Conservation desk','A narrow range','A plant is found in one small valley. A proposed road crosses its only known habitat.','Which concern is supported?','A local disturbance could affect much of its known range','Its small range proves it has no genetic diversity','A road will certainly cause global extinction tomorrow','A restricted known range can increase exposure to a local threat.','forest'],
    ['Terra','Land bureau','Soil lost downstream','A field loses topsoil during a storm. Sediment accumulates in a ditch below the field.','Which process links the observations?','Erosion transported soil and deposition stored some of it','Deposition removed all soil from the field without transport','The ditch created new bedrock in the storm','Erosion, transport and deposition redistribute sediment.','water'],
    ['Harvest','Food bureau','A smaller yield','A farm harvests 80 tonnes from 20 hectares this season and 90 tonnes from 30 hectares next season.','How did yield per hectare change?','It fell from 4 to 3 tonnes per hectare','It rose from 4 to 6 tonnes per hectare','It stayed at 90 tonnes per hectare','Divide each harvest by its cultivated area.','forest'],
    ['Anthropia','City bureau','The longer commute','A survey finds that the median journey to work increased after a new housing district opened. No travel modes were recorded.','Which claim can the survey support?','The median journey increased in the sample','Every commuter switched to a car','The district alone caused the increase','The survey measures journey duration. Mode and causation require more evidence.','air'],
    ['Utopia','Policy bureau','Two clean-up plans','Two plans each remove 50 units of pollution. Plan A costs $100 and Plan B costs $150. Other effects are unknown.','Which comparison follows?','Plan A has a lower cost per unit removed','Plan B removes twice as much pollution','Plan A is certainly best on every social measure','The stated cost per unit is $2 for A and $3 for B. Other impacts may matter.','forest'],
    ['Atmos','Air bureau','Wind changes direction','A monitor downwind of an industrial area records higher particles than an upwind monitor during a steady wind.','What does the comparison suggest?','A local source may contribute to the downwind reading','Wind direction identifies the exact source with certainty','The upwind monitor measures no pollution','The pattern supports investigation of local sources. Source attribution needs more evidence.','air'],
    ['Thermos','Climate desk','A shifting baseline','Two charts show the same temperature series. One uses a 1961 to 1990 reference average and one uses 1991 to 2020.','Why can their anomalies differ?','The reference averages differ','The underlying temperatures must be different','Anomalies are independent of the reference period','An anomaly is a difference from the chosen reference average.','heat'],
    ['Hydra','Water bureau','Salt in the estuary','A survey finds saltier bottom water beneath fresher surface water near a river mouth.','Which interpretation fits the profile?','Denser saline water lies below fresher water','The surface must be saltier than the bottom','The profile proves no mixing occurs anywhere','Salinity can create density stratification in an estuary.','water'],
    ['Bios','Field bureau','Pollinators return','A restored patch attracts more recorded pollinator visits during a matched observation period. Individual insects were not marked.','What increased in the observations?','Recorded visits during the observation period','The number of unique insects by exactly the same amount','The total population across the planet','Visits can be counted repeatedly by the same individual.','forest'],
    ['Extinction','Conservation desk','A connected reserve','Two habitat patches are separated by farmland. A proposed vegetated corridor would connect them.','Which potential benefit is reasonable?','The corridor may support movement between patches','The corridor guarantees every species will survive','The corridor replaces all habitat in both patches','Connectivity can facilitate movement. Outcomes depend on the species and corridor.','forest']
  ];
  const hardReports=[
    ['Gaia','Systems desk','A delayed response','After clearing, groundwater rises for several years before salt reaches the surface. Rainfall remains variable.','Which inference is strongest?','Reduced plant water use may contribute to recharge and salt movement','One wet year proves the only cause','Salt was created by the clearing','A lag is consistent with groundwater movement. Other influences still need checking.','water'],
    ['Atmos','Air bureau','Two monitoring records','A roadside annual mean falls from 30 to 24 units while a park mean falls from 20 to 18.','Which comparison is correct?','The roadside mean fell by 20% and the park mean by 10%','Both means fell by 6%','The park mean fell by 20% and the roadside mean by 10%','Divide each change by its own initial mean.','air'],
    ['Thermos','Climate desk','Attribution confidence','An ensemble gives a heat event probabilities of 0.30 and 0.10 in current and counterfactual climates.','Which risk ratio follows?','The event is three times as likely in the current-climate ensemble','The event is 20 times as likely','The event is certain in both ensembles','The risk ratio is 0.30 divided by 0.10. It depends on the event definition and model.','heat'],
    ['Hydra','Water bureau','An earlier peak','Two storms deliver equal rainfall to a catchment. The second occurs when soils are wetter and its river peak is higher.','What explanation fits the observations?','Wetter soils can produce more rapid runoff','Equal rainfall requires equal peak discharge','The observations prove rainfall intensity was identical','Antecedent moisture affects infiltration and runoff. Other storm characteristics can also differ.','water'],
    ['Bios','Field bureau','Detection uncertainty','Two surveys each visit 20 sites. Detection rises from 8 sites to 12, but the second survey used more observers.','What limits the population inference?','Detection effort changed between surveys','The number of sites was identical so abundance rose exactly 50%','The species was absent at all unsurveyed sites','Changes in detectability can alter recorded occupancy.','forest'],
    ['Extinction','Conservation desk','Reserve trade-offs','A reserve plan covers 80% of a common habitat and 10% of a rare habitat. A second covers 50% of each.','Which comparison is justified?','The second plan represents a larger share of the rare habitat','The first plan necessarily protects more rare habitat','Both plans cover the same share of the rare habitat','Compare the percentages for the same habitat. Total area and connectivity also matter.','forest'],
    ['Terra','Land bureau','Sediment budget','A reach receives 100 tonnes of sediment and exports 70 tonnes in a year. No other inputs or outputs are recorded.','What is the net storage change?','Storage increased by 30 tonnes','Storage decreased by 30 tonnes','Storage increased by 170 tonnes','Net storage equals inputs minus outputs under the stated budget.','water'],
    ['Harvest','Food bureau','Water productivity','Farm A produces 60 tonnes using 20 ML of water. Farm B produces 72 tonnes using 30 ML.','Which farm has higher water productivity?','Farm A at 3 tonnes per ML','Farm B at 3.6 tonnes per ML','Both at 2.4 tonnes per ML','Divide production by water used. Farm B produces 2.4 tonnes per ML.','forest'],
    ['Anthropia','City bureau','Exposure across districts','A citywide mean heat reading falls, while readings rise in two low-canopy districts.','Which headline preserves the evidence?','The citywide mean fell while two districts warmed','Every district cooled','The citywide mean must have risen','An aggregate can mask local variation.','air'],
    ['Utopia','Policy bureau','Marginal costs','Removing the first 10 units costs $100. Removing the next 10 costs another $160.','What is the incremental cost per unit for the second block?','$16 per unit','$10 per unit','$26 per unit','Divide the additional $160 by the additional 10 units.','forest'],
    ['Atmos','Air bureau','A controlled comparison','Two monitors show lower particles after a policy. Wind also increased during the second period.','Which conclusion is defensible?','The policy effect cannot be isolated from the wind change alone','The policy caused the entire decline','Wind cannot affect particle concentrations','Wind changes dispersion. A comparison controlling for weather would strengthen attribution.','air'],
    ['Thermos','Climate desk','Reference periods','An observed temperature is 21 °C. Reference averages are 19 °C and 20 °C for two periods.','What are the respective anomalies?','+2 °C and +1 °C','+1 °C and +2 °C','+40 °C and +41 °C','Subtract each reference average from the observation.','heat'],
    ['Hydra','Water bureau','Relative water level','Ocean level rises 5 mm per year while land rises 2 mm per year at a tide gauge.','What relative rise follows from these rates?','3 mm per year','7 mm per year','10 mm per year','Relative rise is ocean rise minus land uplift.','water'],
    ['Bios','Field bureau','A changing community','A plot contains 20 species in both surveys. Five original species disappear from the records and five new species appear.','What stayed constant in the records?','Species richness stayed at 20 while composition changed','The species composition stayed identical','Every population size stayed constant','Richness counts species. Turnover can occur without a change in richness.','forest'],
    ['Extinction','Conservation desk','Connected populations','Two small populations are isolated. A corridor could allow movement, but it also crosses a disease-affected area.','What should the report weigh?','Potential connectivity benefits and disease transmission risks','Only the corridor length','A guaranteed increase in survival','Connectivity may support movement while also changing exposure to threats.','forest']
  ];
  const stories=[],hardStories=[],checks={},planets={};
  for(const row of [...reports,...hardReports]){
    const [planet,desk,title,scenario,q,correct,a,b,why,art]=row;
    (reports.includes(row)?stories:hardStories).push([desk,title,scenario,q,[correct,a,b],why,art]);
    checks[title]=[q,correct,a,b,why];planets[title]=planet;
  }
  // Each forecast has its own evidence and interpretation. Values are modelled in-game.
  const forecasts=[
    ['RAINFALL INTENSITY','bar','mm/h',[2,5,12,7,4,1],'Which hour has the highest rainfall intensity?',2,'The highest hourly total is 12 mm in the third interval.'],
    ['GAUGE RECOVERY','line','m³/s',[90,72,55,40,29,20],'Which interval has the lowest discharge?',5,'The last plotted discharge is 20 m³/s.'],
    ['TEMPERATURE RANGE','line','°C',[15,19,23,28,25,18],'What is the difference between the highest and lowest temperatures?','13 °C','Subtract 15 °C from 28 °C.'],
    ['PRESSURE RECOVERY','line','hPa',[998,1001,1006,1010,1014,1016],'How did pressure change across the record?','It rose by 18 hPa','The final pressure is 1016 hPa and the first is 998 hPa.'],
    ['WIND VARIATION','bar','km/h',[12,18,25,21,16,10],'Which interval has the strongest mean wind?',2,'The third interval reaches 25 km/h.'],
    ['SOIL MOISTURE','line','%',[28,34,48,56,52,45],'When is modelled soil moisture highest?',3,'The fourth interval reaches 56%.'],
    ['DAILY RAIN TOTAL','bar','mm',[4,8,16,22,10,6],'What is the combined rainfall in the first two intervals?','12 mm','Add the two interval totals of 4 and 8 mm.'],
    ['RIVER RESPONSE','line','m³/s',[18,24,48,82,61,35],'Which interval has the greatest flow?',3,'The fourth interval reaches 82 m³/s.'],
    ['RAIN PROBABILITY','bar','%',[15,25,55,75,50,20],'Which interval has the lowest chance of rain?',0,'The first interval has the lowest forecast probability at 15%.'],
    ['COASTAL WATER LEVEL','line','m',[0.3,0.6,0.9,1.2,0.8,0.4],'What is the peak modelled water level?','1.2 m','The highest plotted water level is 1.2 m.'],
    ['EVAPORATION','bar','mm',[3,4,6,8,5,4],'How much evaporation is shown in the peak interval?','8 mm','The tallest bar represents 8 mm.'],
    ['HUMIDITY SHIFT','line','%',[80,72,64,55,60,68],'How many percentage points separate the first and lowest readings?','25 percentage points','The minimum is 55%, which is 25 percentage points below 80%.'],
    ['WATER STORAGE','line','ML',[50,55,63,70,76,79],'How much did storage increase from first to last?','29 ML','Subtract 50 ML from 79 ML.'],
    ['RAINFALL RECESSION','bar','mm',[24,18,12,8,4,2],'Which interval records half the first interval’s rainfall?',2,'The third interval records 12 mm, half of 24 mm.'],
    ['TEMPERATURE ANOMALY','line','°C anomaly',[0.2,0.3,0.1,0.5,0.7,0.6],'Which interval has the greatest positive anomaly?',4,'The fifth interval is 0.7 °C above the reference.'],
    ['DISCHARGE CHANGE','line','m³/s',[30,40,60,90,75,55],'How much higher is the peak than the first reading?','60 m³/s','The difference between 90 and 30 m³/s is 60 m³/s.'],
    ['WIND RECOVERY','bar','km/h',[32,28,23,19,14,11],'Which interval first falls below 20 km/h?',3,'The fourth interval has a mean wind of 19 km/h.'],
    ['RAINFALL TOTAL','bar','mm',[2,4,6,8,10,12],'What is the total across all six intervals?','42 mm','Add the six rainfall totals to obtain 42 mm.'],
    ['PRESSURE MINIMUM','line','hPa',[1018,1015,1011,1008,1010,1014],'Which interval has the lowest pressure?',3,'The fourth interval records 1008 hPa.'],
    ['SOIL DRYING','line','%',[65,61,58,54,50,46],'How many percentage points did soil moisture fall?','19 percentage points','Subtract the final 46% from the initial 65%.']
  ];
  const forecastAlternatives={
    'TEMPERATURE RANGE':['43 °C','28 °C'],
    'PRESSURE RECOVERY':['It fell by 18 hPa','It rose by 8 hPa'],
    'DAILY RAIN TOTAL':['4 mm','8 mm'],
    'COASTAL WATER LEVEL':['0.9 m','1.0 m'],
    'EVAPORATION':['6 mm','32 mm'],
    'HUMIDITY SHIFT':['35 percentage points','15 percentage points'],
    'WATER STORAGE':['19 ML','79 ML'],
    'DISCHARGE CHANGE':['90 m³/s','120 m³/s'],
    'RAINFALL TOTAL':['36 mm','12 mm'],
    'SOIL DRYING':['46 percentage points','111 percentage points']
  };
  const hardForecasts=[
    ['RUNOFF LAG','line','m³/s',[12,18,26,60,48,30],'If rain peaks at 09:00, how long until the flow peak at 15:00?','6 hours','3 hours','9 hours','The peaks are two three-hour intervals apart.'],
    ['RAINFALL SHARE','bar','mm',[4,8,12,16,12,8],'What fraction of the total falls in the fourth interval?','16 of 60 mm','16 of 48 mm','4 of 60 mm','The six totals sum to 60 mm.'],
    ['THERMAL RANGE','line','°C',[16,21,28,34,29,22],'What is the difference between the peak and first reading?','18 °C','12 °C','50 °C','Subtract 16 °C from 34 °C.'],
    ['PRESSURE TENDENCY','line','hPa',[1020,1016,1011,1007,1008,1012],'How does the final pressure compare with the first?','It is 8 hPa lower','It is 8 hPa higher','It is 13 hPa lower','The final 1012 hPa is 8 hPa below 1020 hPa.'],
    ['WIND CHANGE','bar','km/h',[10,14,22,30,26,18],'By how much does mean wind fall from peak to final interval?','12 km/h','8 km/h','48 km/h','Subtract 18 km/h from the peak of 30 km/h.'],
    ['SOIL SATURATION','line','%',[35,43,58,74,82,80],'How many percentage points does moisture rise from first to peak?','47 points','45 points','117 points','Subtract 35% from 82%.'],
    ['RAIN ACCUMULATION','bar','mm',[6,12,18,24,12,8],'What total falls during the middle two intervals?','42 mm','30 mm','80 mm','Add the third and fourth totals, 18 and 24 mm.'],
    ['FLOW RECESSION','line','m³/s',[20,35,70,100,75,50],'How much lower is the final flow than the peak?','50 m³/s','30 m³/s','150 m³/s','The peak is 100 m³/s and the final flow is 50 m³/s.'],
    ['PROBABILITY CHANGE','bar','%',[20,35,50,70,65,40],'What is the rise from the first to the peak probability?','50 percentage points','70 percentage points','90 percentage points','Subtract 20% from 70%.'],
    ['TIDE RANGE','line','m',[0.4,0.8,1.4,1.6,1.1,0.6],'What is the range of the plotted water levels?','1.2 m','2.0 m','0.2 m','Subtract the minimum 0.4 m from the maximum 1.6 m.'],
    ['EVAPORATION SHARE','bar','mm',[2,3,5,7,5,3],'How much evaporation occurs in the last three intervals?','15 mm','10 mm','25 mm','Add 7, 5 and 3 mm.'],
    ['HUMIDITY FALL','line','%',[82,76,69,60,57,61],'How far below the first reading is the minimum?','25 percentage points','21 percentage points','139 percentage points','Subtract the minimum 57% from the first 82%.'],
    ['STORAGE GAIN','line','ML',[40,48,58,71,79,85],'What fraction of the total gain occurs by the fourth reading?','31 of 45 ML','40 of 85 ML','71 of 85 ML','Storage rises 31 ML by the fourth reading and 45 ML overall.'],
    ['RAIN INTENSITY','bar','mm/h',[3,6,12,18,9,6],'How many times the first intensity is the peak?','6 times','15 times','3 times','Divide the peak 18 mm/h by the first 3 mm/h.'],
    ['ANOMALY SHIFT','line','°C anomaly',[-0.3,-0.1,0.2,0.4,0.5,0.3],'What is the change from first to peak anomaly?','+0.8 °C','+0.2 °C','−0.8 °C','The peak of +0.5 °C is 0.8 °C above −0.3 °C.'],
    ['DISCHARGE RATIO','line','m³/s',[15,25,45,75,60,35],'How many times the initial flow is the peak?','5 times','60 times','3 times','Divide the peak of 75 by the initial 15 m³/s.'],
    ['WIND DECLINE','bar','km/h',[40,34,28,22,16,12],'How many intervals pass before wind first drops below 20 km/h?','4 intervals after the first','3 intervals after the first','5 intervals after the first','The fifth reading is 16 km/h, four intervals after the first.'],
    ['RAINFALL DISTRIBUTION','bar','mm',[5,10,15,20,25,15],'What percentage of the total falls in the last two intervals?','About 44%','About 25%','About 56%','The last two total 40 of 90 mm, or about 44%.'],
    ['PRESSURE DROP','line','hPa',[1022,1018,1013,1008,1010,1015],'How far does pressure recover from its minimum?','7 hPa','14 hPa','5 hPa','The final 1015 hPa is 7 hPa above the minimum 1008 hPa.'],
    ['MOISTURE LOSS','line','%',[70,66,61,55,49,45],'What is the relative decrease from first to final moisture?','About 36%','25%','About 64%','The fall is 25 points. Divide 25 by the initial 70 to obtain about 36%.']
  ];
  function weather(hard=false){
    if(hard){
      const labels=['06','09','12','15','18','21'];
      return hardForecasts.map(([kind,type,unit,values,q,answer,a,b,why])=>{
        const order=root.AtlasReplay.shuffle([answer,a,b].map((v,i)=>({v,i})));
        return {kind,type,unit,values,labels,q,opts:order.map(x=>x.v),answer:order.findIndex(x=>x.i===0),why};
      });
    }
    const labels=['06','09','12','15','18','21'];
    return forecasts.map(([kind,type,unit,values,q,answer,why])=>{
      let opts,correct;
      if(typeof answer==='number'){opts=labels.map(v=>v+':00');correct=answer;}
      else {opts=[answer,...forecastAlternatives[kind]];correct=0;}
      const order=root.AtlasReplay.shuffle(opts.map((v,i)=>({v,i})));
      return {kind,type,unit,values,labels,q,opts:order.map(x=>x.v),answer:order.findIndex(x=>x.i===correct),why};
    });
  }
  const strata=[
    ['Alluvial fan','A steep tributary reaches a broad plain. Gravel spreads at its mouth before a finer surface develops.',['Tributary transported gravel','Gravel spread on the plain','Finer sediment covered the fan']],
    ['Buried soil','A soil horizon lies between two ash beds. Roots penetrate the lower ash but not the upper bed.',['Lower ash fell','Soil and roots developed','Upper ash buried the soil']],
    ['Coastal cliff','A wave-cut platform is cut into bedrock. Beach gravel rests on the platform and a soil covers the gravel inland.',['Bedrock formed','Waves cut the platform','Gravel accumulated on the platform']],
    ['Lake core','Deep lake mud is overlain by reed peat. A flood later laid a thin silt layer across the peat.',['Lake mud accumulated','Reed peat developed','Flood deposited silt']],
    ['Folded beds','Several sedimentary beds were folded together. Flat gravel lies across their eroded edges.',['Sedimentary beds formed','Beds folded and eroded','Flat gravel was deposited']],
    ['Channel migration','A river cut into old floodplain mud. Sand filled the new channel and later fine sediment covered it.',['Floodplain mud accumulated','Channel cut into mud','Channel filled with sand and silt']],
    ['Barrier growth','A sandbar grew across a bay. Quiet water behind it collected mud before marsh plants spread.',['Sandbar extended across bay','Lagoon mud accumulated','Marsh vegetation spread']],
    ['Glacial valley','Ice cut a broad valley in bedrock. A lake filled the depression after retreat, then a stream deposited gravel at its edge.',['Ice eroded bedrock','Lake filled depression','Stream deposited marginal gravel']],
    ['Volcanic sequence','A lava flow cooled into rock. A stream eroded a channel through it, and sand later filled the channel.',['Lava cooled','Stream cut the channel','Sand filled the channel']],
    ['Delta advance','Offshore mud is overlain by mouth-bar sand. A vegetated floodplain later developed on the advancing delta.',['Offshore mud accumulated','Mouth-bar sand accumulated','Floodplain developed']],
    ['Shoreline retreat','A sandy beach was covered by offshore mud as deeper water moved inland. Shell fragments lie in the mud.',['Beach sand accumulated','Water deepened at the site','Offshore mud accumulated']],
    ['Talus slope','Rockfall debris rests at the foot of a cliff. A soil formed between the blocks before a later fall buried it.',['First rockfall deposited blocks','Soil formed among blocks','Second rockfall buried soil']]
  ].map(([name,clue,layers],i)=>({name,clue,layers,colors:[['#b59b77','#846947','#5398be'],['#b59b77','#7b8791','#7e9c74']][i%2]}));
  root.AtlasNewsContent=Object.freeze({stories,hardStories,checks,planets,weather,strata});
})(window);
