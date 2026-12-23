import { mix } from './rig.js';
import { GUARD, STANCE, STAND, compose, alter } from './motions.js';

// ---- Jab có thêm mốc đẩy chân và thu tay để dạy từng bước ----
const JAB_HIT = {
  ...GUARD, pelvis: [0.045, 0.83, -0.01], yaw: 48, twist: 64, lean: 5, head: [0.02, -0.045, 0.005],
  rearFoot: [-0.24, 0.18, 52, 30, 0], leadHand: [0.72, -0.055, -0.045], leadPole: [0, -1, -0.45], leadRoll: 1, leadShoulder: [0.065, 0.05],
};
const part = (k, extra) => ({ ...mix(GUARD, JAB_HIT, k), ...extra });
const JAB = {
  frames: [
    { t: 0, pose: GUARD }, { t: 0.7, pose: GUARD },
    { t: 0.92, pose: part(0.22, { leadRoll: 0.05 }) },
    { t: 1.12, ease: 'strike', pose: JAB_HIT }, { t: 1.27, pose: JAB_HIT },
    { t: 1.44, pose: part(0.35, { leadRoll: 0.35 }) },
    { t: 1.62, ease: 'out', pose: GUARD }, { t: 2.4, pose: GUARD },
  ],
  reach: [{ hand: 'lead', from: 0.7, to: 1.12, hit: 1.2 }], threats: [], marks: [],
};

const CROSS = compose(['2']);
const ONE_TWO = compose(['1', '2']);
const LEAD_HOOK = compose(['3']);
const REAR_HOOK = compose(['4']);
const ONE_TWO_THREE = compose(['1', '2', '3']);
const LEAD_UP = compose(['5']);
const REAR_UP = compose(['6']);
const FEET = compose(['in', 'out', 'left', 'right'], { gap: 0.3 });
const BLOCK = compose(['block', 'parry'], { gap: 0.6 });
const SLIP = compose(['slipOut', 'slipIn'], { gap: 0.5 });
const ROLL = compose(['roll']);
const PIVOT = compose(['pivot', 'unpivot']);
const COUNTER = compose(['1', 'slipOut', '2'], { gap: 0 });
const SHADOW = compose(['1', '2', '3', 'roll', '2'], { gap: 0 });

const mid = (m, i) => m.marks[i].hit + 0.04;
const load = (m, i, d = 0.18) => m.marks[i].from + d;
/** Bản sai của một động tác: giữ nguyên nhịp, sửa tư thế trong khi đang ra đòn. */
const wrong = (m, patch, i = 0, j = i) => alter(m, [{ from: m.marks[i].from + 0.01, to: m.marks[j].to, patch }]);
const lean = (extra) => (p) => ({ lean: p.lean + extra });

const FIST = 'fist';
const REAR_DROP = { rearHand: [0.15, -0.42, 0.17] };
const LEAD_DROP = { leadHand: [0.17, -0.42, -0.17] };

// ---- Bài tập dùng chung khuôn, phần chú ý riêng cho từng bài ----
const drills = (f, { steps = 10, slow = 15, rounds = 2, unit = 'lần' } = {}) => [
  {
    name: 'Tập từng bước', amount: `${steps} ${unit}`,
    how: ['Hình dừng ở bước nào, bạn dừng ở đúng tư thế đó.', `Hết các bước là xong 1 ${unit}. Làm ${steps} ${unit}.`],
    focus: f[0], plan: { type: 'steps', reps: steps },
  },
  {
    name: 'Tập liền mạch, nhanh dần', amount: `${slow} ${unit}`,
    how: ['Làm liền một mạch theo hình, không dừng giữa chừng.', `Cứ sau 5 ${unit}, hình nhanh hơn một chút. Không theo kịp thì cứ làm chậm hơn.`],
    focus: f[1], plan: { type: 'flow', reps: slow, speeds: [0.5, 0.7, 0.9] },
  },
  {
    name: 'Tập theo hiệu lệnh', amount: `${rounds} hiệp, mỗi hiệp 1 phút`,
    how: ['Đứng thế thủ, gối chùng, thở đều và chờ.', 'App đọc và hiện hiệu lệnh thì làm ngay, rồi về thế thủ.', 'Nghỉ 1 phút giữa hai hiệp.'],
    focus: f[2], plan: { type: 'calls', rounds, work: 60, rest: 60 },
  },
];

export const LESSONS = {
  stance: {
    title: 'Thế đứng', short: 'Thế đứng', week: 1, view: 'side', motion: STANCE,
    summary: 'Nền của mọi thứ. Đứng đúng thì đánh có lực, di chuyển được và khó bị ngã.',
    steps: [
      { show: 0.4, title: 'Đứng thẳng', text: 'Hai chân rộng bằng vai, thả lỏng vai và tay. Thuận tay phải thì chân trái sẽ ở trước.' },
      { show: 1.9, title: 'Đặt chân', text: 'Một chân lên trước, chân kia lùi sau và hơi sang ngang. Cả hai mũi chân chếch vào trong. Hai chân không nằm trên một đường thẳng.' },
      { show: 3.2, title: 'Chùng gối', text: 'Gối hơi gập, gót sau nhấc nhẹ. Trọng lượng chia đều hai chân, cảm giác có thể bật đi ngay.' },
      { show: 5, title: 'Lên tay thủ', text: 'Hai nắm tay ngang gò má, khuỷu khép sát sườn, cằm hơi cúi. Mắt nhìn thẳng qua trên nắm tay.' },
    ],
    tips: [['Hít thở', 'Thở đều bằng mũi, vai không gồng. Nếu vai mỏi là đang nhô vai lên.'], ['Tự kiểm tra', 'Nhờ ai đẩy nhẹ vào vai. Không phải bước chân để giữ thăng bằng là đứng đúng.'], FIST],
    mistakes: [
      { title: 'Đứng thẳng gối', fix: 'Gập gối tới khi không nhìn thấy mũi giày. Nhún nhẹ được là đúng.', mark: 'leadKnee', view: 'side', patch: { pelvis: [0, 0.895, 0], rearFoot: [-0.24, 0.18, 52, 0, 0] } },
      { title: 'Tay thủ thấp', fix: 'Chạm đốt ngón cái vào gò má, đó là vị trí đúng để quay về.', mark: 'leadHand', view: 'front', patch: { leadHand: [0.25, -0.36, -0.14], rearHand: [0.17, -0.36, 0.14] } },
      { title: 'Hai chân thẳng hàng', fix: 'Dán một vạch băng dính trên sàn. Mỗi chân phải nằm ở một bên vạch.', mark: 'rearFoot', view: 'front', patch: { rearFoot: [-0.24, -0.1, 52, 20, 0] } },
    ],
    checks: ['Bị đẩy nhẹ vẫn đứng vững', 'Hai nắm tay ngang gò má suốt 1 phút', 'Gót sau nhấc nhẹ, gối chùng', 'Vai thả lỏng, thở đều'],
    drills: drills(['Bước nào cũng nhìn lại chân trước.', 'Vào thế nhanh nhưng không chụm chân.', 'Nghe lệnh là vào thế ngay, sau đó thả lỏng.'], { steps: 6, slow: 9 }),
    calls: [{ text: 'VÀO THẾ', say: 'Vào thế', motion: STANCE, from: 3.6, to: 6.2 }],
    idle: 'stand',
  },
  footwork: {
    title: 'Di chuyển', short: 'Di chuyển', week: 1, view: 'side', motion: FEET,
    summary: 'Đi hướng nào thì chân gần hướng đó bước trước. Hai chân không bao giờ chụm hay bắt chéo.',
    steps: [
      { show: mid(FEET, 0), title: 'Tiến', text: 'Chân sau đẩy, chân trước bước nửa bàn chân. Chân sau theo ngay để về đúng khoảng cách cũ.' },
      { show: mid(FEET, 1), title: 'Lùi', text: 'Chân trước đẩy, chân sau bước lùi. Chân trước theo ngay.' },
      { show: mid(FEET, 2), title: 'Sang bên chân trước', text: 'Chân trước bước sang ngang, chân sau theo. Hông không nhô lên.' },
      { show: mid(FEET, 3), title: 'Sang bên chân sau', text: 'Chân sau bước sang ngang, chân trước theo. Dừng lại phải đúng thế đứng ban đầu.' },
    ],
    tips: [['Hít thở', 'Thở đều, không nín thở khi bước.'], ['Độ dài bước', 'Bước ngắn và sát sàn. Bước dài làm mất thăng bằng và chậm.'], ['Ở nhà', 'Dán băng dính hình chữ thập trên sàn rồi đi theo bốn nhánh.']],
    mistakes: [
      { title: 'Chụm hai chân', fix: 'Sau mỗi bước, dừng lại nhìn chân. Khoảng cách phải bằng lúc đầu.', mark: 'rearFoot', view: 'side', patch: (p) => ({ rearFoot: [p.leadFoot[0] - 0.16, 0.0, 40, 10, 0] }), at: 0 },
      { title: 'Hạ tay khi bước', fix: 'Đi trước gương, chỉ nhìn tay, không nhìn chân.', mark: 'leadHand', view: 'side', patch: { ...LEAD_DROP, ...REAR_DROP }, at: 0, until: 3 },
      { title: 'Nhấp nhô người', fix: 'Tưởng tượng trần nhà ngay sát đầu. Giữ gối chùng khi bước.', mark: 'head', view: 'side', patch: (p) => ({ pelvis: [p.pelvis[0], 0.875, p.pelvis[2]] }), at: 0, until: 3 },
    ],
    checks: ['Đi đủ 4 hướng không chụm chân', 'Tay thủ không rơi khi bước', 'Đầu giữ cùng một độ cao'],
    drills: drills(['Chân nào bước trước? Nói ra thành tiếng.', 'Hai chân luôn giữ cùng khoảng cách.', 'Nghe lệnh mới đi, đi xong đứng yên.'], { steps: 6, slow: 9, unit: 'vòng' }),
    calls: [{ text: 'TIẾN, LÙI', say: 'Tiến, lùi', seq: ['in', 'out'] }, { text: 'SANG NGANG, VỀ', say: 'Sang ngang, về', seq: ['left', 'right'] }],
  },
  jab: {
    title: 'Jab', short: 'Jab', number: 1, hand: 'lead', week: 1, view: 'side', motion: JAB,
    summary: 'Đòn thẳng tay trước. Nhanh, ít tốn sức, dùng để giữ khoảng cách và mở đường cho đòn khác.',
    steps: [
      { show: 0.35, title: 'Thế thủ', text: 'Gối hơi chùng, gót sau nhấc nhẹ. Hai nắm tay ngang gò má, cằm hơi cúi, khuỷu khép.' },
      { show: 0.92, title: 'Đẩy từ chân sau', text: 'Ấn ức bàn chân sau xuống sàn, người dồn nhẹ ra trước. Nắm tay đi thẳng ra, khuỷu vẫn chỉ xuống đất.' },
      { show: 1.2, title: 'Chạm', text: 'Vai trước đẩy tới, nâng lên che cằm. Đoạn cuối mới xoay úp nắm đấm. Tay gần thẳng, không khoá cứng khuỷu.' },
      { show: 1.44, title: 'Thu về', text: 'Kéo tay về đúng đường vừa đi ra, nhanh như lúc đánh, về hẳn gò má rồi mới đánh tiếp.' },
    ],
    tips: [['Hít thở', 'Thở ra ngắn và mạnh ("xì") đúng lúc tay duỗi. Hít vào khi thu tay về.'], FIST],
    mistakes: [
      { title: 'Khuỷu tay bung ra', fix: 'Đứng cách tường một gang tay rồi jab dọc theo tường. Khuỷu chạm tường là đang bung.', mark: 'leadElbow', view: 'front', window: [0.8, 1.5], patch: (p) => ({ leadPole: [0, 0.12, -1], leadHand: [p.leadHand[0], p.leadHand[1], p.leadHand[0] < 0.6 ? -0.24 : p.leadHand[2]] }) },
      { title: 'Tay sau rơi', fix: 'Kẹp chiếc khăn nhỏ giữa tay sau và má. Jab 10 lần khăn không rơi là đạt.', mark: 'rearHand', view: 'side', window: [0.8, 1.5], patch: REAR_DROP },
      { title: 'Thu tay về thấp', fix: 'Dừng một nhịp sau mỗi cú, nhìn gương xem nắm tay đã về ngang gò má chưa.', mark: 'leadHand', view: 'side', window: [1.4, 1.5], patch: { leadHand: [0.38, -0.46, -0.12] } },
      { title: 'Chồm người', fix: 'Mũi không vượt quá gối trước. Với không tới thì bước chân lên.', mark: 'head', view: 'side', window: [0.8, 1.5], patch: lean(16) },
    ],
    checks: ['Tay đi ra và về cùng một đường', 'Tay sau ở gò má suốt 10 cú', 'Vai trước chạm cằm lúc tay duỗi', 'Đánh xong vẫn đứng vững'],
    drills: drills(['Nhớ đúng thứ tự, chưa cần nhanh.', 'Tay đi vòng là đang quá nhanh.', 'Phản ứng nhanh nhưng vai vẫn thả lỏng.'], { unit: 'cú' }),
    calls: [{ text: 'JAB', say: 'Jab', seq: ['1'] }],
  },
  cross: {
    title: 'Cross', short: 'Cross', number: 2, hand: 'rear', week: 2, view: 'side', motion: CROSS,
    summary: 'Đòn thẳng tay sau, mạnh nhất trong các đòn cơ bản. Lực đến từ chân và hông, không phải từ tay.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Trọng lượng chia đều. Vai và tay thả lỏng, tay sau sát gò má.' },
      { show: load(CROSS, 0, 0.12), title: 'Xoay chân sau', text: 'Xoay ức bàn chân sau như dập một điếu thuốc, gót quay ra ngoài. Hông xoay theo.' },
      { show: mid(CROSS, 0), title: 'Chạm', text: 'Vai sau xoay tới trước, tay duỗi thẳng ngang cằm, nắm đấm úp. Tay trước đã về che gò má.' },
      { show: CROSS.marks[1].hit - 0.12, title: 'Thu về', text: 'Hông xoay ngược lại, tay về thẳng gò má, gót sau hạ về vị trí cũ.' },
    ],
    tips: [['Hít thở', 'Thở ra mạnh lúc chạm. Bụng siết lại một thoáng rồi thả.'], ['Lực từ đâu', 'Chân đẩy, hông xoay, vai theo, tay đi sau cùng.'], FIST],
    mistakes: [
      { title: 'Chỉ đánh bằng tay', fix: 'Đặt tay lên hông sau và xoay 10 lần không đánh, sau đó mới thêm tay.', mark: 'hip', view: 'side', patch: { yaw: 40, twist: 14, rearFoot: [-0.24, 0.18, 52, 16, 0] } },
      { title: 'Tay trước rơi', fix: 'Tay trước chạm gò má trong suốt cú đánh. Nhìn gương để kiểm tra.', mark: 'leadHand', view: 'side', patch: LEAD_DROP },
      { title: 'Đổ người ra trước', fix: 'Dừng lại ở lúc chạm. Phải nhấc được chân trước lên mà không ngã.', mark: 'head', view: 'side', patch: lean(15) },
    ],
    checks: ['Gót sau xoay ra ngoài mỗi cú', 'Tay trước ở gò má suốt 10 cú', 'Dừng ở lúc chạm vẫn thăng bằng', 'Vai sau tới gần cằm'],
    drills: drills(['Chân xoay trước, tay đi sau.', 'Đánh nhẹ, chỉ chú ý hông xoay.', 'Chờ lệnh với vai thả lỏng.'], { unit: 'cú' }),
    calls: [{ text: 'CROSS', say: 'Cross', seq: ['2'] }],
  },
  'one-two': {
    title: 'Combo 1-2', short: 'Combo 1-2', week: 2, view: 'side', motion: ONE_TWO,
    summary: 'Jab rồi cross. Combo quan trọng nhất: jab che mắt, cross ăn điểm.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Bắt đầu từ thế đứng đúng, gối chùng.' },
      { show: mid(ONE_TWO, 0), title: 'Jab', text: 'Jab nhanh và gọn, chưa cần mạnh. Tay sau vẫn ở gò má.' },
      { show: mid(ONE_TWO, 1), title: 'Cross', text: 'Tay trước vừa thu về thì tay sau ra. Hai tay đổi chỗ như kéo dây ròng rọc.' },
      { show: ONE_TWO.marks[2].hit - 0.12, title: 'Về thế thủ', text: 'Cả hai tay về gò má. Kiểm tra chân vẫn đúng khoảng cách.' },
    ],
    tips: [['Nhịp', 'Đọc "một-hai" liền nhau, không phải "một... hai".'], ['Hít thở', 'Hai lần thở ra ngắn, mỗi đòn một lần.']],
    mistakes: [
      { title: 'Tay jab về thấp', fix: 'Đánh chậm. Tay trước phải chạm gò má trước khi cross duỗi hết.', mark: 'leadHand', view: 'side', patch: LEAD_DROP, at: 1 },
      { title: 'Cross thiếu xoay hông', fix: 'Jab nhẹ thôi, để dành xoay hông cho đòn sau.', mark: 'hip', view: 'side', patch: { yaw: 42, twist: 16, rearFoot: [-0.24, 0.18, 52, 16, 0] }, at: 1 },
    ],
    checks: ['Hai đòn liền một nhịp', 'Tay jab về gò má trước khi cross chạm', 'Đứng vững sau đòn thứ hai'],
    drills: drills(['Tay này ra thì tay kia về.', 'Giữ nhịp đều, không dồn vào đòn sau.', 'Nghe 1-2 là đánh cả hai, không ngập ngừng.']),
    calls: [{ text: '1-2', say: 'một hai', seq: ['1', '2'] }, { text: '1', say: 'một', seq: ['1'] }],
  },
  'lead-hook': {
    title: 'Móc trước', short: 'Móc trước', number: 3, hand: 'lead', week: 3, view: 'front', motion: LEAD_HOOK,
    summary: 'Đòn vòng bằng tay trước, đi từ bên cạnh. Dùng khi đối thủ ở gần hoặc vừa tránh đòn thẳng.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Khoảng cách gần hơn khi đánh jab. Hai tay ở gò má.' },
      { show: load(LEAD_HOOK, 0, 0.15), title: 'Nạp lực', text: 'Xoay nhẹ hông và vai về phía tay trước, trọng lượng dồn lên chân trước. Khuỷu bắt đầu nâng.' },
      { show: mid(LEAD_HOOK, 0), title: 'Chạm', text: 'Xoay ức bàn chân trước, hông và vai cùng quay vào. Khuỷu cao ngang vai, tay gập vuông góc.' },
      { show: LEAD_HOOK.marks[1].hit - 0.12, title: 'Thu về', text: 'Dừng nắm tay ngang giữa mặt, không quật qua. Kéo thẳng về gò má.' },
    ],
    tips: [['Hít thở', 'Thở ra lúc hông xoay.'], ['Giữ góc tay', 'Tay như một cái khung cứng. Thân xoay thì tay đi theo, tay không tự vung.'], FIST],
    mistakes: [
      { title: 'Vung tay quá rộng', fix: 'Đứng cách tường một cánh tay. Đánh mà tay chạm tường là quá rộng.', mark: 'leadHand', view: 'front', patch: (p) => ({ leadHand: [p.leadHand[0], p.leadHand[1] - 0.02, p.leadHand[2] - 0.2] }) },
      { title: 'Khuỷu tay thấp', fix: 'Nâng khuỷu ngang vai, cẳng tay song song với sàn.', mark: 'leadElbow', view: 'front', patch: { leadPole: [-0.2, -1, -0.5] } },
      { title: 'Tay sau rơi', fix: 'Tay sau áp vào gò má như đang nghe điện thoại.', mark: 'rearHand', view: 'front', patch: REAR_DROP },
    ],
    checks: ['Khuỷu ngang vai lúc chạm', 'Bàn chân trước xoay theo', 'Nắm tay dừng ở giữa mặt', 'Tay sau không rời gò má'],
    drills: drills(['Xoay chân trước cùng lúc với vai.', 'Giữ góc tay vuông suốt đường đi.', 'Đánh gọn rồi về thủ ngay.'], { unit: 'cú' }),
    calls: [{ text: 'MÓC TRƯỚC', say: 'Móc trước', seq: ['3'] }],
  },
  'rear-hook': {
    title: 'Móc sau', short: 'Móc sau', number: 4, hand: 'rear', week: 3, view: 'front', motion: REAR_HOOK,
    summary: 'Đòn vòng bằng tay sau. Mạnh nhưng hở, nên chỉ dùng ở khoảng cách gần.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Đứng gần mục tiêu hơn khi đánh cross.' },
      { show: load(REAR_HOOK, 0, 0.15), title: 'Nạp lực', text: 'Dồn nhẹ trọng lượng lên chân sau, khuỷu sau nâng lên.' },
      { show: mid(REAR_HOOK, 0), title: 'Chạm', text: 'Chân sau và hông xoay như cross, nhưng tay gập vuông góc và đi từ bên cạnh vào.' },
      { show: REAR_HOOK.marks[1].hit - 0.12, title: 'Thu về', text: 'Dừng ở giữa mặt, hông xoay về, tay về gò má.' },
    ],
    tips: [['Hít thở', 'Thở ra lúc hông xoay.'], ['Khi nào dùng', 'Sau móc trước, khi người đã xoay sẵn sang bên kia.'], FIST],
    mistakes: [
      { title: 'Vung tay quá rộng', fix: 'Đánh chậm trước gương, nắm tay không ra xa hơn khuỷu.', mark: 'rearHand', view: 'front', patch: (p) => ({ rearHand: [p.rearHand[0], p.rearHand[1] - 0.02, p.rearHand[2] + 0.2] }) },
      { title: 'Tay trước rơi', fix: 'Tay trước áp gò má suốt cú đánh.', mark: 'leadHand', view: 'front', patch: LEAD_DROP },
      { title: 'Chân sau không xoay', fix: 'Gót sau phải quay ra ngoài. Tập xoay chân 10 lần không đánh.', mark: 'rearFoot', view: 'side', patch: { yaw: 36, twist: 4, rearFoot: [-0.24, 0.18, 52, 10, 0] } },
    ],
    checks: ['Gót sau xoay ra ngoài', 'Khuỷu ngang vai lúc chạm', 'Tay trước không rời gò má'],
    drills: drills(['Chân sau xoay rồi tay mới đi.', 'Tay gập vuông, không duỗi ra.', 'Đánh xong về thủ ngay vì đòn này hở.'], { unit: 'cú' }),
    calls: [{ text: 'MÓC SAU', say: 'Móc sau', seq: ['4'] }, { text: '3-4', say: 'ba bốn', seq: ['3', '4'] }],
  },
  'one-two-three': {
    title: 'Combo 1-2-3', short: 'Combo 1-2-3', week: 4, view: 'side', motion: ONE_TWO_THREE,
    summary: 'Jab, cross, móc trước. Người xoay qua lại nên đòn sau lấy đà từ đòn trước.',
    steps: [
      { show: mid(ONE_TWO_THREE, 0), title: 'Jab', text: 'Jab nhẹ để đo khoảng cách.' },
      { show: mid(ONE_TWO_THREE, 1), title: 'Cross', text: 'Xoay hết hông. Lúc này người đã vặn sẵn cho đòn móc.' },
      { show: mid(ONE_TWO_THREE, 2), title: 'Móc trước', text: 'Hông bật ngược lại, bàn chân trước xoay, khuỷu ngang vai.' },
      { show: ONE_TWO_THREE.marks[3].hit - 0.12, title: 'Về thế thủ', text: 'Hai tay về gò má, chân đúng khoảng cách.' },
    ],
    tips: [['Nhịp', 'Một, hai nhanh; ba mạnh hơn một chút.'], ['Hít thở', 'Ba lần thở ra ngắn.']],
    mistakes: [
      { title: 'Tay sau không về', fix: 'Sau cross, tay sau phải về gò má trước khi móc chạm.', mark: 'rearHand', view: 'side', patch: REAR_DROP, at: 2 },
      { title: 'Khuỷu móc thấp', fix: 'Tập riêng cross rồi móc 10 lần chậm.', mark: 'leadElbow', view: 'front', patch: { leadPole: [-0.2, -1, -0.5] }, at: 2 },
    ],
    checks: ['Ba đòn liền mạch', 'Hông xoay qua rồi xoay lại', 'Không bước lệch chân sau combo'],
    drills: drills(['Dừng ở mỗi đòn, kiểm tra tay còn lại.', 'Để hông dẫn nhịp.', 'Đánh đủ ba đòn dù chậm.']),
    calls: [{ text: '1-2-3', say: 'một hai ba', seq: ['1', '2', '3'] }, { text: '1-2', say: 'một hai', seq: ['1', '2'] }],
  },
  'lead-uppercut': {
    title: 'Uppercut trước', short: 'Uppercut trước', number: 5, hand: 'lead', week: 5, view: 'side', motion: LEAD_UP,
    summary: 'Đòn từ dưới lên bằng tay trước, đánh ở cự ly gần, vào giữa hai tay thủ.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Đứng gần mục tiêu, tay ở gò má.' },
      { show: load(LEAD_UP, 0, 0.19), title: 'Hạ gối', text: 'Chùng gối, vai trước hạ nhẹ. Nắm tay xuống ngang ngực, không thấp hơn.' },
      { show: mid(LEAD_UP, 0), title: 'Chạm', text: 'Chân đẩy thẳng lên, hông xoay vào. Lòng bàn tay quay về phía mình, nắm tay dừng ngang cằm.' },
      { show: LEAD_UP.marks[1].hit - 0.12, title: 'Thu về', text: 'Tay về thẳng gò má, gối chùng lại.' },
    ],
    tips: [['Hít thở', 'Thở ra lúc chân đẩy lên.'], ['Lực từ đâu', 'Từ hai chân đứng lên. Tay chỉ giữ khung.'], FIST],
    mistakes: [
      { title: 'Hạ tay quá thấp', fix: 'Nắm tay không xuống dưới ngực. Hạ người bằng gối, không bằng tay.', mark: 'leadHand', view: 'side', patch: (p) => (p.leadHand[1] < -0.2 ? { leadHand: [0.1, -0.62, -0.16] } : {}) },
      { title: 'Ngả người ra sau', fix: 'Cằm luôn cúi. Đánh trước gương, đầu không ngả.', mark: 'head', view: 'side', patch: lean(-14) },
    ],
    checks: ['Gối chùng rồi mới đánh', 'Nắm tay dừng ngang cằm', 'Tay sau không rời gò má'],
    drills: drills(['Gối xuống, gối lên, tay theo sau.', 'Đường đi ngắn và gọn.', 'Về thủ ngay sau khi đánh.'], { unit: 'cú' }),
    calls: [{ text: 'UPPERCUT TRƯỚC', say: 'Uppercut trước', seq: ['5'] }],
  },
  'rear-uppercut': {
    title: 'Uppercut sau', short: 'Uppercut sau', number: 6, hand: 'rear', week: 5, view: 'side', motion: REAR_UP,
    summary: 'Đòn từ dưới lên bằng tay sau. Mạnh hơn tay trước nhờ hông xoay nhiều hơn.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Đứng gần, tay ở gò má.' },
      { show: load(REAR_UP, 0, 0.19), title: 'Hạ gối', text: 'Chùng gối về phía chân sau, vai sau hạ nhẹ.' },
      { show: mid(REAR_UP, 0), title: 'Chạm', text: 'Chân sau đẩy và xoay, hông bật lên. Lòng bàn tay quay về phía mình, dừng ngang cằm.' },
      { show: REAR_UP.marks[1].hit - 0.12, title: 'Thu về', text: 'Hông xoay về, tay về gò má.' },
    ],
    tips: [['Hít thở', 'Thở ra lúc chân sau đẩy.'], ['Khi nào dùng', 'Sau jab, khi đối thủ cúi đầu.'], FIST],
    mistakes: [
      { title: 'Hạ tay quá thấp', fix: 'Nắm tay không xuống dưới ngực.', mark: 'rearHand', view: 'side', patch: (p) => (p.rearHand[1] < -0.2 ? { rearHand: [0.05, -0.62, 0.17] } : {}) },
      { title: 'Tay trước rơi', fix: 'Tay trước áp gò má suốt cú đánh.', mark: 'leadHand', view: 'side', patch: LEAD_DROP },
    ],
    checks: ['Chân sau xoay khi đánh', 'Nắm tay dừng ngang cằm', 'Tay trước không rời gò má'],
    drills: drills(['Chân đẩy trước, tay theo sau.', 'Không vung tay từ dưới hông.', 'Đánh gọn, về thủ ngay.'], { unit: 'cú' }),
    calls: [{ text: 'UPPERCUT SAU', say: 'Uppercut sau', seq: ['6'] }, { text: '1-6', say: 'một sáu', seq: ['1', '6'] }],
  },
  block: {
    title: 'Đỡ và gạt đòn', short: 'Đỡ và gạt', week: 6, view: 'front', motion: BLOCK,
    summary: 'Đỡ đòn vòng bằng cẳng tay, gạt đòn thẳng bằng lòng bàn tay. Cử động càng nhỏ càng tốt. Nắm đấm xám là của đối thủ.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Tay cao, mắt nhìn ngực đối thủ để thấy cả hai vai.' },
      { show: mid(BLOCK, 0), title: 'Đỡ đòn móc', text: 'Tay bên bị đánh ôm sát đầu như đang chải tóc, khuỷu hướng ra trước. Siết bụng, nhận lực bằng cả người.' },
      { show: mid(BLOCK, 1), title: 'Gạt đòn thẳng', text: 'Tay sau gạt nhẹ sang bên khi đòn tới gần. Chỉ đi khoảng một gang tay.' },
      { show: BLOCK.marks[2].hit - 0.1, title: 'Về thế thủ', text: 'Tay về gò má ngay. Gạt xong mà tay còn ở xa là hở.' },
    ],
    tips: [['Hít thở', 'Thở ra ngắn khi đỡ, đừng nín.'], ['Mắt', 'Không nhắm mắt. Tập bằng cách nhờ người ném nhẹ quả bóng giấy.']],
    mistakes: [
      { title: 'Với tay ra gạt', fix: 'Để đòn tới gần rồi mới gạt. Tay không vượt quá tay trước.', mark: 'rearHand', view: 'side', patch: { rearHand: [0.5, -0.04, -0.12] }, at: 1 },
      { title: 'Đỡ hở đầu', fix: 'Găng phải chạm vào đầu. Có khoảng trống là tay sẽ đập vào mặt mình.', mark: 'leadHand', view: 'front', patch: { leadHand: [0.12, 0.0, -0.33] }, at: 0 },
    ],
    checks: ['Găng chạm đầu khi đỡ', 'Gạt không quá một gang tay', 'Tay về gò má ngay'],
    drills: drills(['Làm chậm, đúng vị trí tay.', 'Cử động nhỏ, không vung.', 'Nghe "Đỡ" hay "Gạt" rồi mới làm.']),
    calls: [{ text: 'ĐỠ', say: 'Đỡ', seq: ['block'] }, { text: 'GẠT', say: 'Gạt', seq: ['parry'] }],
  },
  slip: {
    title: 'Né hai bên', short: 'Né hai bên', week: 7, view: 'front', motion: SLIP,
    summary: 'Đưa đầu ra khỏi đường đấm thẳng, vừa đủ để đòn sượt qua tai. Né xong là ở vị trí đánh trả.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Gối chùng. Né bằng gối và hông, không phải bằng cổ.' },
      { show: mid(SLIP, 0), title: 'Né bên tay sau', text: 'Xoay vai trước vào trong, gối sau chùng thêm. Đầu lệch khoảng một nắm tay, mắt vẫn nhìn đối thủ.' },
      { show: mid(SLIP, 1), title: 'Né bên tay trước', text: 'Xoay vai sau tới, trọng lượng sang chân trước. Tay vẫn ở gò má.' },
      { show: SLIP.marks[2].hit - 0.08, title: 'Về giữa', text: 'Đầu về giữa bằng chân đẩy, sẵn sàng đánh hoặc né tiếp.' },
    ],
    tips: [['Hít thở', 'Thở ra ngắn mỗi lần né.'], ['Ở nhà', 'Treo một chiếc tất có buộc nắm giấy ngang mặt, đẩy cho đung đưa rồi né sang hai bên.']],
    mistakes: [
      { title: 'Né quá xa', fix: 'Chỉ lệch bằng một nắm tay. Né xa thì không đánh trả được.', mark: 'head', view: 'front', patch: (p) => ({ side: p.side * 2 }), at: 0, until: 1 },
      { title: 'Cúi gập nhìn xuống sàn', fix: 'Mắt luôn nhìn ngực đối thủ. Hạ người bằng gối.', mark: 'head', view: 'side', patch: { lean: 34, headPitch: 40 }, at: 0, until: 1 },
      { title: 'Hạ tay khi né', fix: 'Tay dính vào gò má, đầu đi đâu tay theo đó.', mark: 'leadHand', view: 'front', patch: { ...LEAD_DROP, ...REAR_DROP }, at: 0, until: 1 },
    ],
    checks: ['Đầu lệch chỉ một nắm tay', 'Mắt nhìn thẳng khi né', 'Tay không rời gò má'],
    drills: drills(['Gối làm việc, cổ đứng yên.', 'Né rồi về giữa, đều nhịp.', 'Nghe bên nào né bên đó.']),
    calls: [{ text: 'NÉ BÊN TAY SAU', say: 'Tay sau', seq: ['slipOut'] }, { text: 'NÉ BÊN TAY TRƯỚC', say: 'Tay trước', seq: ['slipIn'] }],
  },
  roll: {
    title: 'Cúi vòng', short: 'Cúi vòng', week: 8, view: 'front', motion: ROLL,
    summary: 'Chui dưới đòn móc theo hình chữ U. Còn gọi là roll hoặc bob and weave.',
    steps: [
      { show: load(ROLL, 0, 0.2), title: 'Lệch sang một bên', text: 'Bắt đầu như né bên tay sau.' },
      { show: ROLL.marks[0].hit, title: 'Xuống thấp', text: 'Gập gối hạ thẳng người, đầu xuống dưới đường đòn. Lưng gần thẳng, mắt nhìn trước.' },
      { show: ROLL.marks[0].hit + 0.3, title: 'Lên bên kia', text: 'Chuyển trọng lượng sang chân trước rồi đứng lên ở phía đó.' },
      { show: ROLL.marks[1].hit - 0.08, title: 'Về thế thủ', text: 'Từ vị trí này đánh móc trước rất thuận.' },
    ],
    tips: [['Hít thở', 'Thở ra khi xuống, hít vào khi lên.'], ['Ở nhà', 'Căng sợi dây ngang vai giữa hai ghế, chui qua lại bên dưới.'], ['Đau gối', 'Xuống nông hơn. Không cần xuống sâu nếu gối đau.']],
    mistakes: [
      { title: 'Gập lưng thay vì gập gối', fix: 'Hạ người như ngồi xuống ghế. Lưng không gù.', mark: 'head', view: 'side', patch: (p) => ({ pelvis: [p.pelvis[0], 0.83, p.pelvis[2]], lean: 42, headPitch: 40 }) },
      { title: 'Hạ tay khi cúi', fix: 'Hai tay dính gò má suốt đường chữ U.', mark: 'leadHand', view: 'front', patch: { ...LEAD_DROP, ...REAR_DROP } },
    ],
    checks: ['Hạ bằng gối, lưng không gù', 'Đầu đi theo hình chữ U', 'Mắt luôn nhìn trước'],
    drills: drills(['Vẽ chữ U thật rõ.', 'Đều nhịp, không giật.', 'Cúi xong đứng vững rồi chờ lệnh.'], { slow: 12 }),
    calls: [{ text: 'CÚI', say: 'Cúi', seq: ['roll'] }, { text: 'CÚI, 3', say: 'Cúi, ba', seq: ['roll', '3'] }],
  },
  pivot: {
    title: 'Xoay góc', short: 'Xoay góc', week: 9, view: 'front', motion: PIVOT,
    summary: 'Xoay quanh chân trước để thoát khỏi đường thẳng và có góc đánh mới. Còn gọi là pivot.',
    steps: [
      { show: 0.3, title: 'Thế thủ', text: 'Trọng lượng chia đều.' },
      { show: load(PIVOT, 0, 0.16), title: 'Dồn chân trước', text: 'Dồn nhẹ lên ức bàn chân trước, gót trước nhấc lên.' },
      { show: load(PIVOT, 0, 0.4), title: 'Xoay', text: 'Chân trước làm trụ, chân sau quét một cung sát sàn. Cả người xoay cùng lúc.' },
      { show: PIVOT.marks[0].to - 0.2, title: 'Đặt chân', text: 'Đặt chân sau xuống, đúng lại thế đứng ban đầu, đang nhìn theo hướng mới.' },
    ],
    tips: [['Hít thở', 'Thở ra khi xoay.'], ['Sàn nhà', 'Đi tất trên sàn trơn dễ ngã. Đi giày hoặc chân trần.'], ['Đau gối', 'Nhấc gót trước lên khi xoay để không vặn gối.']],
    mistakes: [
      { title: 'Hạ tay khi xoay', fix: 'Xoay chậm trước gương, chỉ nhìn tay.', mark: 'leadHand', view: 'side', patch: { ...LEAD_DROP, ...REAR_DROP } },
      { title: 'Đứng thẳng người', fix: 'Gối giữ chùng từ đầu đến cuối.', mark: 'leadKnee', view: 'side', patch: { pelvis: [0.05, 0.89, -0.02] } },
    ],
    checks: ['Chân trước xoay tại chỗ', 'Dừng lại đúng thế đứng', 'Tay không rời gò má'],
    drills: drills(['Gót trước nhấc trước khi xoay.', 'Xoay gọn, không lảo đảo.', 'Xoay xong nhìn ngay hướng mới.'], { steps: 8, slow: 12 }),
    calls: [{ text: 'XOAY', say: 'Xoay', seq: ['pivot', 'unpivot'] }, { text: '1-2, XOAY', say: 'một hai, xoay', seq: ['1', '2', 'pivot', 'unpivot'] }],
  },
  counter: {
    title: 'Đánh, né, đánh trả', short: 'Né rồi đánh trả', week: 10, view: 'side', motion: COUNTER,
    summary: 'Jab, né đòn trả của đối thủ, rồi cross ngay. Đây là lúc tấn công và phòng thủ nối vào nhau.',
    steps: [
      { show: mid(COUNTER, 0), title: 'Jab', text: 'Jab để dụ đối thủ đánh trả.' },
      { show: mid(COUNTER, 1), title: 'Né bên tay sau', text: 'Né vừa đủ. Trọng lượng lúc này ở chân sau, như lò xo đã nén.' },
      { show: mid(COUNTER, 2), title: 'Cross', text: 'Bật từ chân sau, đánh thẳng vào chỗ đối thủ vừa hở.' },
      { show: COUNTER.marks[3].hit - 0.1, title: 'Về thế thủ', text: 'Đánh trả một đòn rồi về thủ, không ham.' },
    ],
    tips: [['Nhịp', 'Né và đánh trả liền nhau. Dừng lại sau khi né là mất cơ hội.'], ['Hít thở', 'Thở ra ở cả ba nhịp.']],
    mistakes: [
      { title: 'Hạ tay khi né', fix: 'Tay dính gò má, đầu đi đâu tay theo đó.', mark: 'rearHand', view: 'side', patch: { ...LEAD_DROP, ...REAR_DROP }, at: 1 },
      { title: 'Né quá xa', fix: 'Né chỉ bằng một nắm tay để còn đánh trả được.', mark: 'head', view: 'front', patch: { side: 30 }, at: 1 },
    ],
    checks: ['Né xong đánh trả ngay', 'Tay không rơi khi né', 'Kết thúc ở thế thủ vững'],
    drills: drills(['Rõ từng nhịp: đánh, né, đánh.', 'Nối liền né và cross.', 'Đánh xong về thủ ngay.']),
    calls: [{ text: '1, NÉ, 2', say: 'một, né, hai', seq: ['1', 'slipOut', '2'] }, { text: 'NÉ, 2', say: 'né, hai', seq: ['slipOut', '2'] }],
  },
  shadow: {
    title: 'Tự tập như đấu thật', short: 'Như đấu thật', week: 11, view: 'side', motion: SHADOW,
    summary: 'Ghép mọi thứ: đánh combo, né, đánh tiếp, di chuyển. Tưởng tượng có đối thủ trước mặt.',
    steps: [
      { show: mid(SHADOW, 1), title: 'Vào bằng 1-2', text: 'Jab mở đường, cross theo sau.' },
      { show: mid(SHADOW, 2), title: 'Thêm móc trước', text: 'Hông bật lại, đánh gọn.' },
      { show: mid(SHADOW, 3), title: 'Cúi vòng', text: 'Tưởng tượng đối thủ trả đòn móc. Chui qua bên dưới.' },
      { show: mid(SHADOW, 4), title: 'Đánh trả', text: 'Cross rồi về thế thủ. Bước sang chỗ khác trước khi đánh tiếp.' },
    ],
    tips: [['Nhịp độ', 'Đánh khoảng 60% sức. Mục tiêu là đúng và mượt.'], ['Mỗi hiệp một mục tiêu', 'Hiệp 1 chỉ jab và di chuyển, hiệp 2 thêm combo, hiệp 3 thêm né.']],
    mistakes: [
      { title: 'Đứng yên một chỗ', fix: 'Sau mỗi combo phải bước đi ít nhất một bước.' },
      { title: 'Đánh hết sức từ đầu', fix: 'Vẫn thở được bằng mũi trong nửa đầu mỗi hiệp.' },
    ],
    checks: ['Di chuyển sau mỗi combo', 'Có né hoặc đỡ trong mỗi hiệp', 'Đánh đủ hiệp mà tay không rơi'],
    drills: drills(['Nhớ thứ tự cả chuỗi.', 'Mượt trước, nhanh sau.', 'Nghe gì làm nấy, rồi bước đi.'], { steps: 6, slow: 9 }),
    calls: [{ text: '1-2-3, CÚI, 2', say: 'một hai ba, cúi, hai', seq: ['1', '2', '3', 'roll', '2'] }, { text: '1-2', say: 'một hai', seq: ['1', '2'] }],
  },
};

export const ORDER = Object.keys(LESSONS);
ORDER.forEach((id, i) => {
  const L = LESSONS[id];
  L.id = id;
  L.order = i + 1;
  for (const x of L.mistakes) {
    if (!x.patch) continue;
    if (x.window) x.motion = alter(L.motion, [{ from: x.window[0], to: x.window[1], patch: x.patch }]);
    else if (id === 'stance') x.motion = alter(L.motion, [{ from: 4.1, to: 6.3, patch: x.patch }]);
    else x.motion = wrong(L.motion, x.patch, x.at || 0, x.until ?? x.at ?? 0);
  }
});

// Combo cho đồng hồ hiệp, chỉ gọi khi đã học đủ các bài trong `needs`.
export const COMBOS = [
  { text: 'TIẾN, LÙI', say: 'Tiến, lùi', seq: ['in', 'out'], needs: ['footwork'] },
  { text: 'SANG NGANG, VỀ', say: 'Sang ngang, về', seq: ['left', 'right'], needs: ['footwork'] },
  { text: '1', say: 'một', seq: ['1'], needs: ['jab'] },
  { text: '1-1', say: 'một một', seq: ['1', '1'], needs: ['jab'] },
  { text: '2', say: 'hai', seq: ['2'], needs: ['cross'] },
  { text: '1-2', say: 'một hai', seq: ['1', '2'], needs: ['one-two'] },
  { text: '1-1-2', say: 'một một hai', seq: ['1', '1', '2'], needs: ['one-two'] },
  { text: '3', say: 'ba', seq: ['3'], needs: ['lead-hook'] },
  { text: '3-4', say: 'ba bốn', seq: ['3', '4'], needs: ['rear-hook'] },
  { text: '1-2-3', say: 'một hai ba', seq: ['1', '2', '3'], needs: ['one-two-three'] },
  { text: '2-3-2', say: 'hai ba hai', seq: ['2', '3', '2'], needs: ['one-two-three'] },
  { text: '5-2', say: 'năm hai', seq: ['5', '2'], needs: ['lead-uppercut'] },
  { text: '1-6-3', say: 'một sáu ba', seq: ['1', '6', '3'], needs: ['rear-uppercut'] },
  { text: 'ĐỠ, 2', say: 'Đỡ, hai', seq: ['block', '2'], needs: ['block'] },
  { text: 'NÉ, 2', say: 'Né, hai', seq: ['slipOut', '2'], needs: ['slip'] },
  { text: 'CÚI, 3', say: 'Cúi, ba', seq: ['roll', '3'], needs: ['roll'] },
  { text: '1-2, XOAY', say: 'một hai, xoay', seq: ['1', '2', 'pivot', 'unpivot'], needs: ['pivot'] },
  { text: '1, NÉ, 2', say: 'một, né, hai', seq: ['1', 'slipOut', '2'], needs: ['counter'] },
  { text: '1-2-3, CÚI, 2', say: 'một hai ba, cúi, hai', seq: ['1', '2', '3', 'roll', '2'], needs: ['shadow'] },
];

export const combosFor = (known) => COMBOS.filter((c) => c.needs.every((n) => known.includes(n)));

const bob = { ...GUARD, pelvis: [0, 0.822, 0] };
export const IDLE = {
  guard: { frames: [{ t: 0, pose: GUARD }, { t: 0.5, pose: bob }, { t: 1, pose: GUARD }] },
  stand: { frames: [{ t: 0, pose: STAND }, { t: 1, pose: STAND }] },
};

const cache = new Map();
/** Hình minh hoạ cho một hiệu lệnh. */
export function callMotion(c) {
  if (c.motion) return { motion: c.motion, from: c.from, to: c.to };
  const key = c.seq.join('+');
  if (!cache.has(key)) {
    const motion = compose(c.seq, { rest: 0.05, tail: 0.1 });
    cache.set(key, { motion, from: 0, to: motion.frames.at(-1).t });
  }
  return cache.get(key);
}
