const C = {blk:'#17181a', red:'#c8202a', blu:'#1f5fd1', yel:'#e8b81c', grn:'#1f9a4a', wht:'#e9e7e1'};
const CABLES = [
 {id:'c-ads-bme', name:'STEMMA QT cable', kind:'JST-SH 4-pin, 28 AWG, through a carrier grommet', from:'ADS1115 STEMMA QT', to:'BME688 STEMMA QT', parts:['ads','bme','deck'],
  cores:[['GND',C.blk],['3V3',C.red],['SDA',C.blu],['SCL',C.yel]], r:.42, sp:.48, turns:7,
  path:[['ads',-42,52.2,25.6],['deck',-42,47,31],['deck',-42,41.8,30],['deck',-42,39.1,30],['bme',-16,30,26],['bme',0,21.7,15.6]],
  d0:[0,0,1], d1:[0,0,1]},
 {id:'c-bme-oled', name:'STEMMA QT to female sockets', kind:'JST-SH 4-pin to 4 × 2.54 mm sockets, 28 AWG', from:'BME688 STEMMA QT', to:'OLED header: GND · VCC · SCL · SDA', parts:['bme','oled','deck'],
  cores:[['GND',C.blk],['VCC',C.red],['SCL',C.yel],['SDA',C.blu]], r:.42, sp:.48, turns:8,
  path:[['bme',0,21.7,-15.6],['bme',0,29,-25],['deck',-28.5,39.1,-6],['deck',-28.5,42.2,-6],['deck',-28.5,46,18],['oled',-12,44,38],['oled',0,41.7,44.8]],
  d0:[0,0,-1], d1:[0,-1,0], split1:[['oled',-3.81,41.7,44.8],['oled',-1.27,41.7,44.8],['oled',1.27,41.7,44.8],['oled',3.81,41.7,44.8]]},
 {id:'c-mq3', name:'MQ-3 harness', kind:'3 × 26 AWG, Dupont sockets to JST-XH J2', from:'MQ-3 VCC · GND · AOUT', to:'J2 on the carrier', parts:['mq3','deck'],
  cores:[['VCC',C.red],['GND',C.blk],['AOUT',C.grn]], r:.62, sp:.66, turns:3,
  path:[['mq3',-25.27,35.2,-17.5],['mq3',-25,37.4,-26],['deck',-24,39.1,-33.4],['deck',-24,41.8,-33.4],['deck',-24,43.9,-30.4]],
  d0:[0,1,0], d1:[0,0,-1], split0:[['mq3',-27.81,35.2,-17.5],['mq3',-25.27,35.2,-17.5],['mq3',-22.73,35.2,-17.5]]},
 {id:'c-mq135', name:'MQ-135 harness', kind:'3 × 26 AWG, Dupont sockets to JST-XH J3', from:'MQ-135 VCC · GND · AOUT', to:'J3 on the carrier', parts:['mq135','deck'],
  cores:[['VCC',C.red],['GND',C.blk],['AOUT',C.wht]], r:.62, sp:.66, turns:3,
  path:[['mq135',22.73,35.2,-17.5],['mq135',23,37.4,-26],['deck',24,39.1,-33.4],['deck',24,41.8,-33.4],['deck',24,43.9,-30.4]],
  d0:[0,1,0], d1:[0,0,-1], split0:[['mq135',20.19,35.2,-17.5],['mq135',22.73,35.2,-17.5],['mq135',25.27,35.2,-17.5]]},
 {id:'c-fan', name:'Fan leads', kind:'2 × 28 AWG stock leads to JST-XH J4', from:'Fan + (red) · − (black)', to:'J4: 5 V and AO3400 drain', parts:['fan','chamber','deck'],
  cores:[['+5 V',C.red],['−',C.blk]], r:.5, sp:.52, turns:4,
  path:[['fan',55.2,10,-12],['chamber',56,22,-37],['deck',55,41,-37],['deck',44,43.9,-30.4]],
  d0:[1,0,0], d1:[0,0,-1]}];
const CBYID = Object.fromEntries(CABLES.map((c) => [c.id, c]));
