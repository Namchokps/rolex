export interface WatchPartSpec {
  id:
    | 'strap'
    | 'caseBack'
    | 'rotor'
    | 'movementPlate'
    | 'gearTrain'
    | 'balanceWheel'
    | 'mainspringBarrel'
    | 'dial'
    | 'hands'
    | 'crystal';
  numeral: string;
  name: string;
  category: string;
  description: string;
  specLabel: string;
  specValue: string;
  /** Y offset when fully exploded (meters in watch space, bottom-to-top) */
  explodedY: number;
  /** Camera position offset relative to the part world position (desktop) */
  camOffset: [number, number, number];
  /** Camera look-at slight offset relative to part center (desktop) */
  lookOffset: [number, number, number];
  /** Simplified wider camera offset on mobile */
  mobileCamOffset: [number, number, number];
  /** Side panel alignment on desktop */
  align: 'left' | 'right';
  /** Focal distance tweak for bokeh pass */
  focusBias: number;
}

export const WATCH_PARTS: WatchPartSpec[] = [
  {
    id: 'strap',
    numeral: '01',
    name: 'สาย President ทอง & เพชร',
    category: 'สาย & ความวิบวับ',
    description:
      'สายข้อกลม 3 ชิ้นทรง President อันเป็นเอกลักษณ์ สีทอง 18k ตัดเงาสลับด้าน ฝังเพชร pavé เต็มทุกข้อ สไตล์ Day-Date 40 ตัวท็อป!',
    specLabel: 'ทรงสาย',
    specValue: 'President 18k Gold · Pavé Diamonds',
    explodedY: -3.25,
    camOffset: [3.2, -0.5, 5.2],
    lookOffset: [0.0, -0.25, 0.0],
    mobileCamOffset: [2.4, -0.4, 7.6],
    align: 'left',
    focusBias: 0,
  },
  {
    id: 'caseBack',
    numeral: '02',
    name: 'ฝาหลังเปลือย',
    category: 'บอดี้ด้านหลัง',
    description:
      'ฝาหลังสตีลเปิดช่องกระจกแซฟไฟร์ใสกิ๊ง พลิกมาส่องกลไกข้างในได้แบบเต็มตา ฟีลโชว์ความโปรให้เพื่อนดูแล้วร้องว้าว',
    specLabel: 'กันน้ำ',
    specValue: '50 m / 5 ATM · เกลียวล็อก 6 แฉก',
    explodedY: -2.25,
    camOffset: [2.4, -1.6, 3.6],
    lookOffset: [0.15, 0.0, 0.0],
    mobileCamOffset: [2.0, -1.4, 6.2],
    align: 'right',
    focusBias: 0,
  },
  {
    id: 'rotor',
    numeral: '03',
    name: 'โรเตอร์ทองคำ',
    category: 'ระบบขึ้นลาน',
    description:
      'ลูกเหวี่ยงทองคำแชมเปญ 18k แบบโปร่งแสง แค่ขยับแขนเบาๆ มันก็หมุนชาร์จพลังงานให้เอง ออโต้ล้วนๆ ไม่ต้องง้อถ่านเลย',
    specLabel: 'วัสดุ & ลาน',
    specValue: 'ทอง 18k · ขึ้นลานสองทาง 72 ชม.',
    explodedY: -1.48,
    camOffset: [-2.6, 1.35, 3.5],
    lookOffset: [-0.15, 0.0, 0.0],
    mobileCamOffset: [-2.2, 1.6, 5.9],
    align: 'left',
    focusBias: 0,
  },
  {
    id: 'movementPlate',
    numeral: '04',
    name: 'แท่นเครื่อง',
    category: 'โครงสร้างหลัก',
    description:
      'ฐานเครื่องขัดลาย Côtes de Genève พร้อมสะพานหลายชั้น ทับทิม 14 เม็ด สกรูสีน้ำเงิน 14 ตัว และสปริงคลิก งานแน่นแบบนาฬิกาสวิสแท้ๆ',
    specLabel: 'ดีเทลเครื่อง',
    specValue: '14 Jewels · 14 Blued Screws',
    explodedY: -0.78,
    camOffset: [2.75, 1.55, 3.45],
    lookOffset: [0.1, 0.0, 0.0],
    mobileCamOffset: [2.0, 1.8, 5.8],
    align: 'right',
    focusBias: 0,
  },
  {
    id: 'gearTrain',
    numeral: '05',
    name: 'ชุดเฟืองส่งกำลัง',
    category: 'ระบบเฟือง',
    description:
      'ชุดฟันเฟือง 2 ชั้นรวม 12 ตัว + วงแหวนขับวันที่และแกนไขลาน หมุนประสานกันแบบเรียลไทม์ เห็นแล้วโคตรเพลินตา!',
    specLabel: 'ชุดเกียร์',
    specValue: '12 เฟือง + แกนไขลาน · หมุนจริง',
    explodedY: -0.02,
    camOffset: [-2.45, 1.65, 3.05],
    lookOffset: [-0.1, 0.0, 0.0],
    mobileCamOffset: [-1.8, 1.9, 5.5],
    align: 'left',
    focusBias: 0,
  },
  {
    id: 'balanceWheel',
    numeral: '06',
    name: 'บาลานซ์วีล',
    category: 'หัวใจของเวลา',
    description:
      'นี่แหละหัวใจตัวจริง! แกว่งไปกลับ 8 ครั้งต่อวินาทีพร้อมขดสปริงจิ๋วที่หายใจได้ คุมเวลาให้แม่นแบบไม่หลุดจังหวะ',
    specLabel: 'ความถี่',
    specValue: '28,800 vph · 4 Hz · ±2 วิ/วัน',
    explodedY: 0.78,
    camOffset: [2.15, 1.55, 2.55],
    lookOffset: [0.22, 0.0, -0.05],
    mobileCamOffset: [1.6, 1.8, 4.9],
    align: 'right',
    focusBias: -0.05,
  },
  {
    id: 'mainspringBarrel',
    numeral: '07',
    name: 'กระปุกลาน',
    category: 'คลังพลังงาน',
    description:
      'ข้างในซ่อนขดลวดสีน้ำเงินที่อัดพลังงานไว้แน่นๆ ปล่อยแรงออกมานิ่งๆ ยาวๆ 3 วันเต็ม ถอดวางไว้ก็ยังไม่หยุดเดิน',
    specLabel: 'สำรองพลังงาน',
    specValue: '72 ชั่วโมง · กระปุกเดี่ยวแรงนิ่ง',
    explodedY: 1.55,
    camOffset: [-2.25, 1.55, 2.85],
    lookOffset: [-0.18, 0.0, 0.08],
    mobileCamOffset: [-1.6, 1.75, 5.3],
    align: 'left',
    focusBias: 0,
  },
  {
    id: 'dial',
    numeral: '08',
    name: 'หน้าปัดเขียว Day-Date 40',
    category: 'หน้าปัด',
    description:
      'หน้าปัดเขียวมรกตซันเบิร์สต์สุดคลาสสิก ช่องแสดงวัน WEDNESDAY ที่ 12 นาฬิกา ช่องวันที่ 25 ที่ 3 นาฬิกา และขีดทอง 18k เข้าธีมคริสต์มาสสุดๆ!',
    specLabel: 'ดีไซน์หน้าปัด',
    specValue: 'Emerald Sunburst · Day & Date',
    explodedY: 2.38,
    camOffset: [2.5, 1.85, 3.3],
    lookOffset: [0.1, 0.0, 0.0],
    mobileCamOffset: [1.9, 2.1, 5.7],
    align: 'right',
    focusBias: 0,
  },
  {
    id: 'hands',
    numeral: '09',
    name: 'เข็มโดฟิน',
    category: 'ตัวบอกเวลา',
    description:
      'เข็มทรงแหลมตัดเหลี่ยมคมกริบสะท้อนแสงทุกมุม มาพร้อมเข็มวินาทีกวาดเนียนๆ ไม่มีกระตุก ดูเวลาทีไรก็ฟิน',
    specLabel: 'คาแรคเตอร์',
    specValue: 'เจียระไนเหลี่ยม · กวาด 8 จังหวะ/วิ',
    explodedY: 3.18,
    camOffset: [-2.2, 1.9, 2.95],
    lookOffset: [-0.1, 0.0, 0.0],
    mobileCamOffset: [-1.5, 2.2, 5.3],
    align: 'left',
    focusBias: 0,
  },
  {
    id: 'crystal',
    numeral: '10',
    name: 'ขอบหยักทอง & เพชร + Cyclops',
    category: 'ขอบเพชร & เลนส์',
    description:
      'ขอบหยัก 72 แฉกทอง 18k ล้อมเพชรบริลเลียนท์คัต 48 เม็ด ครอบด้วยกระจกแซฟไฟร์และเลนส์ขยาย Cyclops เหนือช่องวันที่',
    specLabel: 'ดีไซน์ขอบ',
    specValue: 'Fluted 18k Gold + 48 Diamonds',
    explodedY: 4.02,
    camOffset: [2.6, 1.65, 3.6],
    lookOffset: [0.05, 0.0, 0.0],
    mobileCamOffset: [1.8, 1.8, 6.0],
    align: 'right',
    focusBias: 0,
  },
];

export const PART_COUNT = WATCH_PARTS.length;
