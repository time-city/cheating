(() => {
  "use strict";

  const DATA = window.KTCT_DATA || { topics: [], trueFalseBank: [], whyBank: [] };
  const TOPICS = DATA.topics;
  const TF_BANK = DATA.trueFalseBank;
  const WHY_BANK = DATA.whyBank;

  const STORAGE_KEY = "ktct_due_progress_v1";
  const savedProgress = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  const progress = {
    tfStatus: savedProgress.tfStatus || {},
    tfSaved: savedProgress.tfSaved || {},
    whyLearned: savedProgress.whyLearned || {},
    genCount: savedProgress.genCount || 0,
  };

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    updateTopProgress();
  }

  function fmtNum(n, maxDec = 4) {
    if (Number.isInteger(n)) return n.toLocaleString("vi-VN");
    const rounded = Number(n.toFixed(maxDec));
    return rounded.toLocaleString("vi-VN", { maximumFractionDigits: maxDec });
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // =========================================================================
  // THUẬT TOÁN SINH 6 DẠNG BÀI TẬP TÍNH TOÁN (BẢN GỐC + BIẾN ĐỔI SỐ LIỆU MỚI)
  // =========================================================================
  const MATH_ARCHETYPES = [
    {
      id: "m1",
      shortName: "Dạng 1: Đề Thi Thật 2022",
      title: "Dạng 1 (Đề thi thật trong ảnh): Từ m và p' tìm Tổng TB sử dụng, Giá trị HH & Tích lũy",
      generate(variant = false) {
        let year = 2022;
        let nextYear = 2023;
        let m = 56;
        let pRate = 32;
        let tbldShare = 80;
        let c2Mult = 7;
        let yearsFixed = 12;
        let outputQ = 600000;
        let accumRate = 60;

        if (variant) {
          const templates = [
            { m: 45, pRate: 25, tbldShare: 80, c2Mult: 8, yearsFixed: 10, outputQ: 500000, accumRate: 50 },
            { m: 72, pRate: 30, tbldShare: 75, c2Mult: 5, yearsFixed: 10, outputQ: 600000, accumRate: 50 },
            { m: 64, pRate: 32, tbldShare: 80, c2Mult: 7, yearsFixed: 15, outputQ: 660000, accumRate: 50 },
            { m: 90, pRate: 36, tbldShare: 80, c2Mult: 9, yearsFixed: 12, outputQ: 680000, accumRate: 60 },
            { m: 48, pRate: 24, tbldShare: 75, c2Mult: 4, yearsFixed: 12, outputQ: 400000, accumRate: 50 },
          ];
          year = 2024;
          nextYear = 2025;
          ({ m, pRate, tbldShare, c2Mult, yearsFixed, outputQ, accumRate } = pick(templates));
        }

        const k = m / (pRate / 100);
        const tbld = k * (tbldShare / 100);
        const v = tbld / (c2Mult + 1);
        const c2 = v * c2Mult;
        const c1Kh = k - tbld;
        const c1 = c1Kh * yearsFixed;
        const totalK = c1 + c2 + v;
        const C_sd = c1 + c2;
        const G = k + m;
        const unitValDong = (G * 1e9) / outputQ;

        const mAccum = m * (accumRate / 100);
        const dC = mAccum * (C_sd / totalK);
        const dV = mAccum * (v / totalK);
        const C_next = C_sd + dC;
        const V_next = v + dV;

        const c_cp = c1Kh + c2;
        const dC_cp = mAccum * (c_cp / k);
        const dV_cp = mAccum * (v / k);

        return {
          typeId: "m1",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài gốc Đề thi thật trong ảnh",
          prompt: `Năm ${year}, một doanh nghiệp sản xuất da giầy có giá trị thặng dư thu được là ${fmtNum(m)} tỷ đồng và tỷ suất lợi nhuận hàng năm là ${pRate}% (năm ${year}). Tư bản lưu động sử dụng trong năm chiếm ${tbldShare}% chi phí sản xuất; giá trị nguyên, nhiên vật liệu gấp ${c2Mult} lần giá trị tiền lương; Tư bản cố định của doanh nghiệp có thời gian sử dụng ${yearsFixed} năm (giả sử giá cả bằng giá trị hàng hóa).`,
          requirements: [
            `1. Tính tổng giá trị tư bản của doanh nghiệp đang sử dụng vào năm ${year}.`,
            `2. Tính tổng giá trị hàng hóa của doanh nghiệp sản xuất trong năm ${year} và giá trị của 1 đơn vị hàng hóa với năng suất lao động của doanh nghiệp sản xuất trong năm là ${fmtNum(outputQ)} sản phẩm.`,
            `3. Giả sử doanh nghiệp sử dụng ${accumRate}% giá trị thặng dư của năm ${year} để tích lũy tư bản vào năm ${nextYear}. Hãy xác định số lượng tư bản bất biến và tư bản khả biến của doanh nghiệp vào năm ${nextYear} (Giả định cấu tạo hữu cơ của tư bản không đổi).`
          ],
          inputs: [
            { label: `Ý 1: Tổng TB đang sử dụng (${year})`, expected: totalK, unit: "tỷ đồng" },
            { label: `Ý 2a: Tổng giá trị hàng hóa G`, expected: G, unit: "tỷ đồng" },
            { label: `Ý 2b: Giá trị 1 đơn vị SP`, expected: unitValDong, unit: "đồng/SP" },
            { label: `Ý 3a: TBBB (C) năm ${nextYear}`, expected: C_next, altExpected: c_cp + dC_cp, unit: "tỷ đồng" },
            { label: `Ý 3b: TBKB (V) năm ${nextYear}`, expected: V_next, altExpected: v + dV_cp, unit: "tỷ đồng" },
          ],
          steps: [
            {
              title: `1. Tổng giá trị tư bản đang sử dụng năm ${year}`,
              body: `• Tỷ suất lợi nhuận tính trên chi phí sản xuất: p' = (m / k) × 100% = ${pRate}%
⇒ Chi phí sản xuất trong năm: k = m / ${pRate / 100} = ${fmtNum(m)} / ${pRate / 100} = ${fmtNum(k)} (tỷ đồng).
• Tư bản lưu động sử dụng trong năm: c2 + v = ${tbldShare}% × k = ${fmtNum(tbld)} (tỷ đồng).
  Mà c2 = ${c2Mult}v ⇒ (${c2Mult} + 1)v = ${fmtNum(tbld)} ⇒ v = ${fmtNum(v)} tỷ đồng; c2 = ${fmtNum(c2)} tỷ đồng.
• Giá trị khấu hao tư bản cố định trong năm: c1_kh = k − (c2 + v) = ${fmtNum(k)} − ${fmtNum(tbld)} = ${fmtNum(c1Kh)} (tỷ đồng).
• Tư bản cố định đang sử dụng (${yearsFixed} năm): c1 = ${fmtNum(c1Kh)} × ${yearsFixed} = ${fmtNum(c1)} (tỷ đồng).
⇒ Tổng giá trị tư bản đang sử dụng năm ${year}: K = c1 + c2 + v = ${fmtNum(c1)} + ${fmtNum(c2)} + ${fmtNum(v)} = ${fmtNum(totalK)} tỷ đồng (trong đó TBBB C = c1 + c2 = ${fmtNum(C_sd)} tỷ đồng; TBKB V = ${fmtNum(v)} tỷ đồng).`
            },
            {
              title: `2. Tổng giá trị hàng hóa và giá trị 1 đơn vị sản phẩm`,
              body: `• Tổng giá trị hàng hóa sản xuất năm ${year}: G = k + m = ${fmtNum(k)} + ${fmtNum(m)} = ${fmtNum(G)} (tỷ đồng).
• Giá trị của 1 đơn vị hàng hóa: g = ${fmtNum(G)} tỷ đồng / ${fmtNum(outputQ)} SP = ${fmtNum(unitValDong)} đồng/sản phẩm.`
            },
            {
              title: `3. Quy mô TBBB và TBKB năm ${nextYear} sau tích lũy`,
              body: `• Quỹ tích lũy tư bản: m_tl = ${accumRate}% × ${fmtNum(m)} = ${fmtNum(mAccum)} (tỷ đồng).
• Cấu tạo hữu cơ của tổng tư bản đang sử dụng: C / V = ${fmtNum(C_sd)} / ${fmtNum(v)} = ${fmtNum(C_sd / v)} / 1.
• Vì CTHC không đổi nên:
  - TBBB phụ thêm: ΔC = ${fmtNum(mAccum)} × (${fmtNum(C_sd)} / ${fmtNum(totalK)}) = ${fmtNum(dC)} (tỷ đồng) ⇒ C_${nextYear} = ${fmtNum(C_sd)} + ${fmtNum(dC)} = ${fmtNum(C_next)} tỷ đồng.
  - TBKB phụ thêm: ΔV = ${fmtNum(mAccum)} × (${fmtNum(v)} / ${fmtNum(totalK)}) = ${fmtNum(dV)} (tỷ đồng) ⇒ V_${nextYear} = ${fmtNum(v)} + ${fmtNum(dV)} = ${fmtNum(V_next)} tỷ đồng.
(Lưu ý thêm: Nếu tính theo tư bản chi phí trong năm c_cp = ${fmtNum(c_cp)} tỷ, v = ${fmtNum(v)} tỷ thì Δc = ${fmtNum(dC_cp)} tỷ, Δv = ${fmtNum(dV_cp)} tỷ).`
            }
          ]
        };
      }
    },
    {
      id: "m2",
      shortName: "Dạng 2: Bài 1 (Tích lũy & p')",
      title: "Dạng 2 (Bài 1 - Dạng toán.docx): Tích lũy tư bản từ tỷ lệ thời gian LĐ & So sánh p'",
      generate(variant = false) {
        let m = 1830;
        let accumPct = 65;
        let tNum = 4;
        let tDen = 7;
        let cNumStr = "5,2";
        let kDenStr = "6,5";
        let cShare = 0.8;
        let mPrimeAfter = 86;

        if (variant) {
          const templates = [
            { m: 2400, accumPct: 60, tNum: 1, tDen: 2, cNumStr: "4", kDenStr: "5", cShare: 0.8, mPrimeAfter: 115 },
            { m: 1500, accumPct: 50, tNum: 2, tDen: 3, cNumStr: "3", kDenStr: "4", cShare: 0.75, mPrimeAfter: 64 },
            { m: 3600, accumPct: 70, tNum: 2, tDen: 5, cNumStr: "7,2", kDenStr: "9", cShare: 0.8, mPrimeAfter: 165 },
            { m: 1800, accumPct: 55, tNum: 4, tDen: 7, cNumStr: "4,5", kDenStr: "6", cShare: 0.75, mPrimeAfter: 88 },
          ];
          ({ m, accumPct, tNum, tDen, cNumStr, kDenStr, cShare, mPrimeAfter } = pick(templates));
        }

        const tPrimeNum = tDen - tNum;
        const mPrimeBefore = (tPrimeNum / tNum) * 100;
        const v = m / (tPrimeNum / tNum);
        const vShare = 1 - cShare;
        const K = v / vShare;
        const c = K * cShare;
        const cOverV = c / v;

        const mTl = m * (accumPct / 100);
        const dc = mTl * cShare;
        const dv = mTl * vShare;
        const cAfter = c + dc;
        const vAfter = v + dv;

        const pBefore = mPrimeBefore / (cOverV + 1);
        const pAfter = mPrimeAfter / (cOverV + 1);
        const diffP = pAfter - pBefore;

        return {
          typeId: "m2",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài 1 gốc trong Dạng toán.docx",
          prompt: `Một doanh nghiệp tư bản thực hiện đầu tư mới. Giá trị thặng dư thu được là ${fmtNum(m)} và được sử dụng cho đầu tư mới là ${accumPct}%; thời gian lao động tất yếu của công nhân trong doanh nghiệp bằng ${tNum}/${tDen} thời gian lao động; giá trị tư liệu sản xuất chiếm ${cNumStr}/${kDenStr} tổng giá trị tư bản.`,
          requirements: [
            "1. Xác định giá trị tư bản bất biến và giá trị tư bản khả biến sau khi tích lũy tư bản với cấu tạo hữu cơ của tư bản không thay đổi.",
            `2. Tỷ suất lợi nhuận của tư bản sau tích lũy tư bản thay đổi thế nào so với trước khi tích lũy nếu tỷ suất giá trị thặng dư sau tích lũy tư bản là ${mPrimeAfter}%?`
          ],
          inputs: [
            { label: "Ý 1a: TBBB sau tích lũy (c')", expected: cAfter, unit: "đvtt" },
            { label: "Ý 1b: TBKB sau tích lũy (v')", expected: vAfter, unit: "đvtt" },
            { label: "Ý 2a: Tỷ suất LN trước tích lũy", expected: pBefore, unit: "%" },
            { label: "Ý 2b: Tỷ suất LN sau tích lũy", expected: pAfter, unit: "%" },
          ],
          steps: [
            {
              title: "1. Tìm TBBB (c) và TBKB (v) trước và sau tích lũy",
              body: `• Thời gian LĐ tất yếu t = (${tNum}/${tDen})T ⇒ Thời gian LĐ thặng dư t' = T − t = (${tPrimeNum}/${tDen})T.
⇒ Tỷ suất GTTD trước tích lũy: m' = (t' / t) × 100% = (${tPrimeNum} / ${tNum}) × 100% = ${fmtNum(mPrimeBefore)}%.
• Mà m = ${fmtNum(m)} ⇒ Tư bản khả biến ban đầu: v = m / (m'/100) = ${fmtNum(m)} / (${tPrimeNum}/${tNum}) = ${fmtNum(v)}.
• Giá trị TLSX (c) chiếm ${cNumStr}/${kDenStr} = ${fmtNum(cShare * 100)}% tổng tư bản ⇒ v chiếm ${fmtNum(vShare * 100)}% tổng tư bản:
  Tổng tư bản K = c + v = ${fmtNum(v)} / ${fmtNum(vShare)} = ${fmtNum(K)} ⇒ c = ${fmtNum(c)} (Cấu tạo hữu cơ c/v = ${fmtNum(cOverV)}/1).
• Quỹ tích lũy tư bản: ΔK = ${accumPct}% × ${fmtNum(m)} = ${fmtNum(mTl)}.
  Do c/v = ${fmtNum(cOverV)}/1 không đổi nên:
  - Δc = ${fmtNum(mTl)} × ${fmtNum(cShare)} = ${fmtNum(dc)} ⇒ TBBB sau tích lũy: c_sau = ${fmtNum(c)} + ${fmtNum(dc)} = ${fmtNum(cAfter)}.
  - Δv = ${fmtNum(mTl)} × ${fmtNum(vShare)} = ${fmtNum(dv)} ⇒ TBKB sau tích lũy: v_sau = ${fmtNum(v)} + ${fmtNum(dv)} = ${fmtNum(vAfter)}.`
            },
            {
              title: "2. So sánh tỷ suất lợi nhuận trước và sau tích lũy",
              body: `• Tỷ suất lợi nhuận trước tích lũy: p'_trước = [m / (c + v)] × 100% = (${fmtNum(m)} / ${fmtNum(K)}) × 100% = ${fmtNum(pBefore)}%.
• Tỷ suất lợi nhuận sau tích lũy (với c/v = ${fmtNum(cOverV)} không đổi và m'_sau = ${mPrimeAfter}%):
  p'_sau = m'_sau / (c/v + 1) = ${mPrimeAfter}% / (${fmtNum(cOverV)} + 1) = ${fmtNum(pAfter)}%.
⇒ Vậy tỷ suất lợi nhuận sau tích lũy ${diffP >= 0 ? "TĂNG thêm" : "GIẢM đi"} ${fmtNum(Math.abs(diffP))}% (từ ${fmtNum(pBefore)}% thành ${fmtNum(pAfter)}%).`
            }
          ]
        };
      }
    },
    {
      id: "m3",
      shortName: "Dạng 3: Bài 2 (Khấu hao & Chu chuyển)",
      title: "Dạng 3 (Bài 2 - Dạng toán.docx): Khấu hao nhiều tài sản cố định & Chu chuyển TBLĐ theo tháng",
      generate(variant = false) {
        let machineVal = 65280, machineYrs = 12;
        let buildingVal = 20000, buildingYrs = 25;
        let roadVal = 10000, roadYrs = 20;
        let matPerCycle = 13000, matMonths = 2;
        let wagePerMonth = 2000;
        let outputQ = 50000;
        let tRatio = 1.5;

        if (variant) {
          const templates = [
            { machineVal: 72000, machineYrs: 12, buildingVal: 25000, buildingYrs: 25, roadVal: 12000, roadYrs: 15, matPerCycle: 10000, matMonths: 2, wagePerMonth: 2500, outputQ: 40000, tRatio: 1.2 },
            { machineVal: 60000, machineYrs: 10, buildingVal: 30000, buildingYrs: 20, roadVal: 8000, roadYrs: 16, matPerCycle: 15000, matMonths: 3, wagePerMonth: 3000, outputQ: 50000, tRatio: 1.5 },
            { machineVal: 84000, machineYrs: 14, buildingVal: 20000, buildingYrs: 20, roadVal: 10000, roadYrs: 10, matPerCycle: 12000, matMonths: 2, wagePerMonth: 2000, outputQ: 60000, tRatio: 1.4 },
          ];
          ({ machineVal, machineYrs, buildingVal, buildingYrs, roadVal, roadYrs, matPerCycle, matMonths, wagePerMonth, outputQ, tRatio } = pick(templates));
        }

        const rem = matPerCycle + wagePerMonth;
        const totalInvest = machineVal + buildingVal + roadVal + rem;

        const kh1 = machineVal / machineYrs;
        const kh2 = buildingVal / buildingYrs;
        const kh3 = roadVal / roadYrs;
        const c1Kh = kh1 + kh2 + kh3;

        const matTurns = 12 / matMonths;
        const c2Year = matPerCycle * matTurns;
        const vYear = wagePerMonth * 12;
        const cYear = c1Kh + c2Year;
        const mYear = vYear * tRatio;
        const GYear = cYear + vYear + mYear;
        const unitVal = GYear / outputQ;

        return {
          typeId: "m3",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài 2 gốc trong Dạng toán.docx",
          prompt: `Một doanh nghiệp đầu tư ${fmtNum(totalInvest)} đơn vị tiền tệ để sản xuất điện thoại di động, trong đó gồm:
- ${fmtNum(machineVal)} đơn vị tiền tệ để mua máy móc và thiết bị, sử dụng trong ${machineYrs} năm.
- ${fmtNum(buildingVal)} đơn vị tiền tệ để xây dựng nhà xưởng và kho tàng, sử dụng trong ${buildingYrs} năm.
- ${fmtNum(roadVal)} đơn vị tiền tệ để xây dựng đường sá, mua sắm phương tiện vận tải, sử dụng trong ${roadYrs} năm.
Còn lại ${fmtNum(rem)} đơn vị tiền tệ chi tiêu như sau:
- ${fmtNum(matPerCycle)} đơn vị tiền tệ để mua nguyên, vật liệu, nhiên liệu, ${matMonths} tháng mua một lần.
- ${fmtNum(wagePerMonth)} đơn vị tiền tệ dùng để trả lương công nhân và quản lý mỗi tháng.`,
          requirements: [
            `Xác định tổng giá trị hàng hóa cả năm và giá trị của mỗi chiếc điện thoại di động, biết rằng mỗi năm doanh nghiệp sản xuất được ${fmtNum(outputQ)} chiếc, thời gian lao động thặng dư gấp ${fmtNum(tRatio)} lần thời gian lao động tất yếu (giả sử giá cả bằng giá trị).`
          ],
          inputs: [
            { label: "Tổng khấu hao TBCĐ/năm (c1)", expected: c1Kh, unit: "đvtt" },
            { label: "Tổng chi phí NVL/năm (c2)", expected: c2Year, unit: "đvtt" },
            { label: "Tổng tiền lương/năm (v)", expected: vYear, unit: "đvtt" },
            { label: "Tổng giá trị SP cả năm (G)", expected: GYear, unit: "đvtt" },
            { label: "Giá trị 1 chiếc điện thoại", expected: unitVal, unit: "đvtt" },
          ],
          steps: [
            {
              title: "1. Tính hao phí tư bản bất biến (c = c1_kh + c2) trong 1 năm",
              body: `• Khấu hao tư bản cố định trong 1 năm:
  c1_kh = (${fmtNum(machineVal)} / ${machineYrs}) + (${fmtNum(buildingVal)} / ${buildingYrs}) + (${fmtNum(roadVal)} / ${roadYrs})
        = ${fmtNum(kh1)} + ${fmtNum(kh2)} + ${fmtNum(kh3)} = ${fmtNum(c1Kh)} (đvtt).
• Chi phí nguyên, nhiên, vật liệu trong 1 năm (${matMonths} tháng mua 1 lần ⇒ ${matTurns} lần/năm):
  c2 = ${fmtNum(matPerCycle)} × ${matTurns} = ${fmtNum(c2Year)} (đvtt).
⇒ Tổng TBBB chuyển vào sản phẩm trong năm: c = ${fmtNum(c1Kh)} + ${fmtNum(c2Year)} = ${fmtNum(cYear)} (đvtt).`
            },
            {
              title: "2. Tính tư bản khả biến (v), giá trị thặng dư (m) và giá trị 1 sản phẩm",
              body: `• Tổng tư bản khả biến (tiền lương) trong 1 năm (12 tháng):
  v = ${fmtNum(wagePerMonth)} × 12 = ${fmtNum(vYear)} (đvtt).
• Vì t' = ${fmtNum(tRatio)}t ⇒ tỷ suất GTTD m' = (t' / t) × 100% = ${fmtNum(tRatio * 100)}%.
⇒ Tổng giá trị thặng dư tạo ra trong năm: m = ${fmtNum(tRatio)} × ${fmtNum(vYear)} = ${fmtNum(mYear)} (đvtt).
• Tổng giá trị của ${fmtNum(outputQ)} chiếc điện thoại:
  G = c + v + m = ${fmtNum(cYear)} + ${fmtNum(vYear)} + ${fmtNum(mYear)} = ${fmtNum(GYear)} (đvtt).
⇒ Giá trị của mỗi chiếc điện thoại: g = ${fmtNum(GYear)} / ${fmtNum(outputQ)} = ${fmtNum(unitVal)} (đơn vị tiền tệ).`
            }
          ]
        };
      }
    },
    {
      id: "m4",
      shortName: "Dạng 4: Bài 3 (Giá trị 1 ĐVSP)",
      title: "Dạng 4 (Bài 3 - Dạng toán.docx): Tính trực tiếp cơ cấu giá trị trên 1 đơn vị sản phẩm",
      generate(variant = false) {
        let c1Total = 1092000;
        let years = 12;
        let c2Unit = 25.5;
        let vShareTbld = 15;
        let tRatio = 1.2;
        let outputQ = 6500;

        if (variant) {
          const templates = [
            { c1Total: 960000, years: 10, c2Unit: 32, vShareTbld: 20, tRatio: 1.5, outputQ: 8000 },
            { c1Total: 1200000, years: 15, c2Unit: 21, vShareTbld: 25, tRatio: 1.4, outputQ: 5000 },
            { c1Total: 720000, years: 12, c2Unit: 17, vShareTbld: 15, tRatio: 1.2, outputQ: 6000 },
            { c1Total: 1440000, years: 12, c2Unit: 36, vShareTbld: 10, tRatio: 1.5, outputQ: 10000 },
          ];
          ({ c1Total, years, c2Unit, vShareTbld, tRatio, outputQ } = pick(templates));
        }

        const c1Year = c1Total / years;
        const c1Unit = c1Year / outputQ;
        const tbldUnit = c2Unit / (1 - vShareTbld / 100);
        const vUnit = tbldUnit * (vShareTbld / 100);
        const mUnit = vUnit * tRatio;
        const gUnit = c1Unit + c2Unit + vUnit + mUnit;

        return {
          typeId: "m4",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài 3 gốc trong Dạng toán.docx",
          prompt: `Một nhà tư bản sản xuất kinh doanh sữa, tổng giá trị tư bản cố định là ${fmtNum(c1Total)} đơn vị tiền tệ, sử dụng trong ${years} năm và trích khấu hao cho mỗi năm bằng nhau; hao phí nguyên vật liệu cho một sản phẩm là ${fmtNum(c2Unit)} đơn vị tiền tệ; tiền lương trả cho một sản phẩm bằng ${vShareTbld}% tổng giá trị tư bản lưu động tính trên một sản phẩm; thời gian lao động thặng dư bằng ${fmtNum(tRatio)} lần thời gian lao động tất yếu.`,
          requirements: [
            `Tính giá trị của một đơn vị sản phẩm được sản xuất ra với năng suất lao động là ${fmtNum(outputQ)} đơn vị sản phẩm/năm (giả sử giá cả hàng hóa bằng giá trị hàng hóa).`
          ],
          inputs: [
            { label: "Khấu hao TBCĐ cho 1 SP (c1)", expected: c1Unit, unit: "đvtt" },
            { label: "Tiền lương cho 1 SP (v)", expected: vUnit, unit: "đvtt" },
            { label: "GTTD trong 1 SP (m)", expected: mUnit, unit: "đvtt" },
            { label: "Giá trị 1 đơn vị sản phẩm (g)", expected: gUnit, unit: "đvtt" },
          ],
          steps: [
            {
              title: "1. Tính khấu hao TBCĐ (c1) và tiền lương (v) trong 1 đơn vị sản phẩm",
              body: `• Mức trích khấu hao TBCĐ mỗi năm: ${fmtNum(c1Total)} / ${years} = ${fmtNum(c1Year)} (đvtt/năm).
⇒ Khấu hao TBCĐ chuyển vào 1 đơn vị sản phẩm: c1_sp = ${fmtNum(c1Year)} / ${fmtNum(outputQ)} = ${fmtNum(c1Unit)} (đvtt).
• Tư bản lưu động cho 1 sản phẩm gồm (c2_sp + v_sp). Vì v_sp chiếm ${vShareTbld}% TBLĐ nên c2_sp chiếm ${100 - vShareTbld}% TBLĐ:
  ⇒ TBLĐ trên 1 SP = ${fmtNum(c2Unit)} / ${(100 - vShareTbld) / 100} = ${fmtNum(tbldUnit)} (đvtt).
  ⇒ Tiền lương trả cho 1 SP: v_sp = ${vShareTbld}% × ${fmtNum(tbldUnit)} = ${fmtNum(vUnit)} (đvtt).`
            },
            {
              title: "2. Tính giá trị thặng dư (m) và tổng giá trị 1 đơn vị sản phẩm",
              body: `• Vì t' = ${fmtNum(tRatio)}t ⇒ tỷ suất GTTD m' = ${fmtNum(tRatio * 100)}% ⇒ m_sp = ${fmtNum(tRatio)} × ${fmtNum(vUnit)} = ${fmtNum(mUnit)} (đvtt).
• Giá trị của 1 đơn vị sản phẩm:
  g = c1_sp + c2_sp + v_sp + m_sp = ${fmtNum(c1Unit)} + ${fmtNum(c2Unit)} + ${fmtNum(vUnit)} + ${fmtNum(mUnit)} = ${fmtNum(gUnit)} (đơn vị tiền tệ).`
            }
          ]
        };
      }
    },
    {
      id: "m5",
      shortName: "Dạng 5: Bài 4 (LNBQ & Giá cả SX)",
      title: "Dạng 5 (Bài 4 - Dạng toán.docx): Tỷ suất lợi nhuận bình quân & Giá cả sản xuất 3 ngành",
      generate(variant = false) {
        let vD = 5000, dNumStr = "1,5", dDenStr = "13,5", dRatio = 9, mRateD = 120;
        let cE = 7000, eNumStr = "2,3", eDenStr = "18,4", eVRatio = 1 / 8, mRateE = 150;
        let kF = 13899, fNumStr = "10,2", fDenStr = "12,3", cF = 11526, mRateF = 85;

        if (variant) {
          const templates = [
            {
              vD: 4000, dNumStr: "1", dDenStr: "5", dRatio: 5, mRateD: 100,
              cE: 15000, eNumStr: "1", eDenStr: "6", eVRatio: 1 / 6, mRateE: 120,
              kF: 12000, fNumStr: "3", fDenStr: "4", cF: 9000, mRateF: 100
            },
            {
              vD: 3000, dNumStr: "1,5", dDenStr: "9", dRatio: 6, mRateD: 120,
              cE: 14000, eNumStr: "1", eDenStr: "8", eVRatio: 1 / 8, mRateE: 140,
              kF: 16000, fNumStr: "4", fDenStr: "5", cF: 12800, mRateF: 100
            },
            {
              vD: 6000, dNumStr: "2", dDenStr: "10", dRatio: 5, mRateD: 110,
              cE: 16000, eNumStr: "1", eDenStr: "5", eVRatio: 1 / 5, mRateE: 130,
              kF: 20000, fNumStr: "7", fDenStr: "10", cF: 14000, mRateF: 90
            },
          ];
          ({ vD, dNumStr, dDenStr, dRatio, mRateD, cE, eNumStr, eDenStr, eVRatio, mRateE, kF, fNumStr, fDenStr, cF, mRateF } = pick(templates));
        }

        const kD = vD * dRatio;
        const cD = kD - vD;
        const mD = vD * (mRateD / 100);

        const kE = cE / (1 - eVRatio);
        const vE = kE - cE;
        const mE = vE * (mRateE / 100);

        const vF = kF - cF;
        const mF = vF * (mRateF / 100);

        const sumK = kD + kE + kF;
        const sumM = mD + mE + mF;
        const pBarPct = (sumM / sumK) * 100;

        const gcsxD = kD + (sumM / sumK) * kD;
        const gcsxE = kE + (sumM / sumK) * kE;
        const gcsxF = kF + (sumM / sumK) * kF;

        return {
          typeId: "m5",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài 4 gốc trong Dạng toán.docx",
          prompt: `Giả sử trong xã hội có các ngành sản xuất với số liệu cụ thể như sau:
- Ngành D: có tư bản khả biến là ${fmtNum(vD)} triệu đô và chiếm tỷ lệ ${dNumStr}/${dDenStr} tổng giá trị tư bản; mức độ bóc lột là ${mRateD}%.
- Ngành E: có tư bản bất biến là ${fmtNum(cE)} triệu đô; giá trị sức lao động chiếm tỷ lệ ${eNumStr}/${eDenStr} tổng giá trị tư bản; mức độ bóc lột là ${mRateE}%.
- Ngành F: có tư bản đầu tư là ${fmtNum(kF)} triệu đô, giá trị tư bản bất biến chiếm tỷ lệ ${fNumStr}/${fDenStr} tổng giá trị tư bản; tỷ suất giá trị thặng dư là ${mRateF}%.`,
          requirements: [
            "Hãy xác định tỷ suất lợi nhuận bình quân của xã hội và giá cả sản xuất của mỗi ngành (giả định tư bản cố định chuyển hết giá trị vào sản phẩm)."
          ],
          inputs: [
            { label: "Tỷ suất LNBQ xã hội (p'¯)", expected: Number(pBarPct.toFixed(2)), unit: "%" },
            { label: "Giá cả SX ngành D", expected: Number(gcsxD.toFixed(2)), unit: "triệu đô" },
            { label: "Giá cả SX ngành E", expected: Number(gcsxE.toFixed(2)), unit: "triệu đô" },
            { label: "Giá cả SX ngành F", expected: Number(gcsxF.toFixed(2)), unit: "triệu đô" },
          ],
          steps: [
            {
              title: "1. Xác định tư bản đầu tư (K = c + v) và giá trị thặng dư (m) từng ngành",
              body: `• Ngành D: v_D = ${fmtNum(vD)}, chiếm ${dNumStr}/${dDenStr} = 1/${fmtNum(dRatio)} tổng tư bản ⇒ K_D = ${fmtNum(kD)} triệu đô (c_D = ${fmtNum(cD)}).
  m_D = ${mRateD}% × ${fmtNum(vD)} = ${fmtNum(mD)} triệu đô.
• Ngành E: v_E chiếm ${eNumStr}/${eDenStr} tổng tư bản ⇒ c_E chiếm ${fmtNum((1 - eVRatio) * 100)}% tổng tư bản ⇒ K_E = ${fmtNum(cE)} / ${fmtNum(1 - eVRatio)} = ${fmtNum(kE)} triệu đô; v_E = ${fmtNum(vE)} triệu đô.
  m_E = ${mRateE}% × ${fmtNum(vE)} = ${fmtNum(mE)} triệu đô.
• Ngành F: K_F = ${fmtNum(kF)} triệu đô; c_F = (${fNumStr}/${fDenStr}) × ${fmtNum(kF)} = ${fmtNum(cF)} triệu đô ⇒ v_F = ${fmtNum(vF)} triệu đô.
  m_F = ${mRateF}% × ${fmtNum(vF)} = ${fmtNum(mF)} triệu đô.`
            },
            {
              title: "2. Tỷ suất lợi nhuận bình quân và Giá cả sản xuất mỗi ngành",
              body: `• Tổng tư bản xã hội: ΣK = ${fmtNum(kD)} + ${fmtNum(kE)} + ${fmtNum(kF)} = ${fmtNum(sumK)} triệu đô.
• Tổng giá trị thặng dư: Σm = ${fmtNum(mD)} + ${fmtNum(mE)} + ${fmtNum(mF)} = ${fmtNum(sumM)} triệu đô.
⇒ Tỷ suất lợi nhuận bình quân: p'¯ = (Σm / ΣK) × 100% = (${fmtNum(sumM)} / ${fmtNum(sumK)}) × 100% ≈ ${fmtNum(pBarPct, 2)}%.
• Giá cả sản xuất từng ngành (GCSX = k + p¯ = K + p'¯ × K):
  - Ngành D: GCSX_D = ${fmtNum(kD)} + ${fmtNum((sumM / sumK) * kD, 2)} = ${fmtNum(gcsxD, 2)} triệu đô.
  - Ngành E: GCSX_E = ${fmtNum(kE)} + ${fmtNum((sumM / sumK) * kE, 2)} = ${fmtNum(gcsxE, 2)} triệu đô.
  - Ngành F: GCSX_F = ${fmtNum(kF)} + ${fmtNum((sumM / sumK) * kF, 2)} = ${fmtNum(gcsxF, 2)} triệu đô.`
            }
          ]
        };
      }
    },
    {
      id: "m6",
      shortName: "Dạng 6: Bài 5 (Tổng hợp 6 ý)",
      title: "Dạng 6 (Bài 5 - Dạng toán.docx): Bài toán tổng hợp 6 yêu cầu (CPSX, TBCĐ, CTHC, Tích lũy, Δm)",
      generate(variant = false) {
        let y1 = 2015, y2 = 2016;
        let khMach = 2.6;
        let c2 = 13;
        let khBuild = 2.2;
        let v = 5;
        let mRate1 = 90;
        let fixedYears = 15;
        let outputQ = 120000;
        let accumPct = 40;
        let mRate2 = 97;

        if (variant) {
          const templates = [
            { khMach: 2.4, c2: 14, khBuild: 1.6, v: 4, mRate1: 100, fixedYears: 10, outputQ: 100000, accumPct: 50, mRate2: 110 },
            { khMach: 3.2, c2: 18, khBuild: 1.8, v: 6, mRate1: 120, fixedYears: 12, outputQ: 150000, accumPct: 50, mRate2: 125 },
            { khMach: 2.5, c2: 15, khBuild: 1.5, v: 5, mRate1: 80, fixedYears: 15, outputQ: 100000, accumPct: 50, mRate2: 90 },
          ];
          y1 = 2024;
          y2 = 2025;
          ({ khMach, c2, khBuild, v, mRate1, fixedYears, outputQ, accumPct, mRate2 } = pick(templates));
        }

        const c1Kh = Number((khMach + khBuild).toFixed(4));
        const cSpent = Number((c1Kh + c2).toFixed(4));
        const vSpent = v;
        const tbcdSpent = c1Kh;
        const tbldSpent = Number((c2 + v).toFixed(4));

        const c1Used = Number((c1Kh * fixedYears).toFixed(4));
        const C_used = Number((c1Used + c2).toFixed(4));
        const totalK_used = Number((C_used + v).toFixed(4));
        const cthcUsed = C_used / v;

        const m1 = Number((v * (mRate1 / 100)).toFixed(4));
        const G1 = Number((cSpent + v + m1).toFixed(4));
        const unitValUSD = (G1 * 1e6) / outputQ;

        const mTl = Number((m1 * (accumPct / 100)).toFixed(4));
        const dC = Number((mTl * (C_used / totalK_used)).toFixed(4));
        const dV = Number((mTl * (v / totalK_used)).toFixed(4));

        const v2 = v + dV;
        const m2 = v2 * (mRate2 / 100);
        const diffM = m2 - m1;

        return {
          typeId: "m6",
          isVariant: variant,
          badge: variant ? "Số liệu mới do thuật toán sinh" : "Bài 5 gốc trong Dạng toán.docx",
          prompt: `Một tư bản ngành sữa có chi phí sản xuất của năm ${y1} như sau:
- Khấu hao máy móc, thiết bị sử dụng trong sản xuất: ${fmtNum(khMach)} triệu USD.
- Chi phí cho nguyên, vật liệu, nhiên liệu: ${fmtNum(c2)} triệu USD.
- Khấu hao kho hàng, nhà xưởng, các công trình khác phục vụ cho sản xuất: ${fmtNum(khBuild)} triệu USD.
- Trả lương công nhân và lao động quản lý: ${fmtNum(v)} triệu USD.
- Tỷ suất giá trị thặng dư là ${mRate1}%.`,
          requirements: [
            `1. Xác định tổng giá trị tư bản bất biến, tư bản khả biến, tư bản cố định và tư bản lưu động mà doanh nghiệp đã chi phí trong năm ${y1}.`,
            `2. Giá trị tư bản cố định đang sử dụng là bao nhiêu nếu biết rằng tư bản cố định có thời gian sử dụng là ${fixedYears} năm?`,
            `3. Xác định cơ cấu giá trị của tổng số hàng hóa được sản xuất trong năm ${y1} và cấu tạo hữu cơ của tư bản.`,
            `4. Xác định giá trị mỗi đơn vị sản phẩm biết rằng mỗi năm sản xuất được ${fmtNum(outputQ)} sản phẩm.`,
            `5. Giả định cấu tạo hữu cơ của tư bản không đổi, nếu nhà tư bản dành ${accumPct}% giá trị thặng dư để tích lũy mở rộng sản xuất cho năm ${y2} thì TBBB và TBKB phụ thêm là bao nhiêu?`,
            `6. Giá trị thặng dư của năm ${y2} tăng thêm bao nhiêu so với năm ${y1} nếu tỷ suất giá trị thặng dư năm ${y2} là ${mRate2}%?`
          ],
          inputs: [
            { label: "Ý 1: TBBB đã chi phí (c)", expected: cSpent, unit: "tr USD" },
            { label: "Ý 2: TBCĐ đang sử dụng", expected: c1Used, unit: "tr USD" },
            { label: "Ý 3: Tổng giá trị HH (G)", expected: G1, unit: "tr USD" },
            { label: "Ý 4: Giá trị 1 đơn vị SP", expected: unitValUSD, unit: "USD/SP" },
            { label: "Ý 5: TBKB phụ thêm (Δv)", expected: dV, unit: "tr USD" },
            { label: "Ý 6: GTTD tăng thêm (Δm)", expected: Number(diffM.toFixed(4)), unit: "tr USD" },
          ],
          steps: [
            {
              title: `1 & 2. Các bộ phận tư bản đã chi phí năm ${y1} và TBCĐ đang sử dụng`,
              body: `• Khấu hao TBCĐ trong năm: c1_kh = ${fmtNum(khMach)} + ${fmtNum(khBuild)} = ${fmtNum(tbcdSpent)} triệu USD.
• TBBB đã chi phí: c = c1_kh + c2 = ${fmtNum(tbcdSpent)} + ${fmtNum(c2)} = ${fmtNum(cSpent)} triệu USD.
• TBKB đã chi phí: v = ${fmtNum(vSpent)} triệu USD.
• TBCĐ đã chi phí = ${fmtNum(tbcdSpent)} triệu USD; TBLĐ đã chi phí = c2 + v = ${fmtNum(c2)} + ${fmtNum(v)} = ${fmtNum(tbldSpent)} triệu USD.
• Giá trị TBCĐ đang sử dụng (${fixedYears} năm): c1 = ${fmtNum(tbcdSpent)} × ${fixedYears} = ${fmtNum(c1Used)} triệu USD.`
            },
            {
              title: `3 & 4. Cơ cấu giá trị tổng hàng hóa, CTHC và giá trị 1 sản phẩm`,
              body: `• Giá trị thặng dư năm ${y1}: m = ${mRate1}% × ${fmtNum(v)} = ${fmtNum(m1)} triệu USD.
• Tổng giá trị hàng hóa: G = c + v + m = ${fmtNum(cSpent)} + ${fmtNum(v)} + ${fmtNum(m1)} = ${fmtNum(G1)} triệu USD (Cơ cấu: ${fmtNum(cSpent)}c + ${fmtNum(v)}v + ${fmtNum(m1)}m).
• Cấu tạo hữu cơ của tổng tư bản đang sử dụng: C_sd = c1 + c2 = ${fmtNum(c1Used)} + ${fmtNum(c2)} = ${fmtNum(C_used)} triệu USD; V_sd = ${fmtNum(v)} triệu USD ⇒ C / V = ${fmtNum(C_used)} / ${fmtNum(v)} = ${fmtNum(cthcUsed)} / 1.
• Giá trị 1 đơn vị sản phẩm: g = ${fmtNum(G1)} triệu USD / ${fmtNum(outputQ)} SP = ${fmtNum(unitValUSD)} USD/sản phẩm.`
            },
            {
              title: `5 & 6. Tư bản phụ thêm (Δc, Δv) và mức tăng GTTD năm ${y2}`,
              body: `• Quỹ tích lũy: m_tl = ${accumPct}% × ${fmtNum(m1)} = ${fmtNum(mTl)} triệu USD.
• Với CTHC C/V = ${fmtNum(cthcUsed)}/1 không đổi (tổng ${fmtNum(cthcUsed + 1)} phần):
  - TBBB phụ thêm: Δc = ${fmtNum(mTl)} × (${fmtNum(C_used)} / ${fmtNum(totalK_used)}) = ${fmtNum(dC)} triệu USD.
  - TBKB phụ thêm: Δv = ${fmtNum(mTl)} × (${fmtNum(v)} / ${fmtNum(totalK_used)}) = ${fmtNum(dV)} triệu USD.
• Tư bản khả biến năm ${y2}: v_${y2} = ${fmtNum(v)} + ${fmtNum(dV)} = ${fmtNum(v2)} triệu USD.
• Giá trị thặng dư năm ${y2} (với m'_${y2} = ${mRate2}%): m_${y2} = ${mRate2}% × ${fmtNum(v2)} = ${fmtNum(m2)} triệu USD.
⇒ Giá trị thặng dư năm ${y2} tăng thêm so với năm ${y1}: Δm = ${fmtNum(m2)} − ${fmtNum(m1)} = ${fmtNum(diffM)} triệu USD.`
            }
          ]
        };
      }
    }
  ];

  // =========================================================================
  // BỘ ĐỀ CỐ ĐỊNH + THUẬT TOÁN TẠO ĐỀ MỚI PHÂN TẦNG
  // =========================================================================
  const PRESET_EXAMS = [
    {
      id: "real-2022",
      name: "Đề Thực Tế Mẫu (Trong ảnh đề thi DUE)",
      tfIds: ["tf-1", "tf-2", "tf-70", "tf-139", "tf-140"],
      whyId: "why-5",
      mathTypeIdx: 0,
    },
    {
      id: "preset-1",
      name: "Đề Chuẩn 1 (Phủ Dạng toán Bài 1)",
      tfIds: ["tf-3", "tf-54", "tf-79", "tf-112", "tf-141"],
      whyId: "why-1",
      mathTypeIdx: 1,
    },
    {
      id: "preset-2",
      name: "Đề Chuẩn 2 (Phủ Dạng toán Bài 2)",
      tfIds: ["tf-9", "tf-59", "tf-84", "tf-101", "tf-147"],
      whyId: "why-3",
      mathTypeIdx: 2,
    },
    {
      id: "preset-3",
      name: "Đề Chuẩn 3 (Phủ Dạng toán Bài 3)",
      tfIds: ["tf-13", "tf-60", "tf-89", "tf-108", "tf-151"],
      whyId: "why-4",
      mathTypeIdx: 3,
    },
    {
      id: "preset-4",
      name: "Đề Chuẩn 4 (Phủ Dạng toán Bài 4)",
      tfIds: ["tf-18", "tf-62", "tf-93", "tf-124", "tf-144"],
      whyId: "why-8",
      mathTypeIdx: 4,
    },
    {
      id: "preset-5",
      name: "Đề Chuẩn 5 (Phủ Dạng toán Bài 5)",
      tfIds: ["tf-47", "tf-68", "tf-82", "tf-130", "tf-150"],
      whyId: "why-9",
      mathTypeIdx: 5,
    },
    {
      id: "preset-6",
      name: "Đề Chuẩn 6 (Tổng hợp bẫy hay sai)",
      tfIds: ["tf-52", "tf-61", "tf-85", "tf-114", "tf-135"],
      whyId: "why-10",
      mathTypeIdx: 0,
    },
  ];

  function weightedPick(items, weightFn) {
    const weights = items.map(weightFn);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function generateAlgorithmicExam(useVariantMath) {
    progress.genCount += 1;
    saveProgress();

    const tfWeight = (item) => {
      const st = progress.tfStatus[item.id];
      if (st === "wrong") return 10;
      if (!st) return 6;
      return 1;
    };

    const shuffledTopics = [...TOPICS].sort(() => Math.random() - 0.5).slice(0, 5);
    const topicOrder = TOPICS.map((t) => t.id);
    shuffledTopics.sort((a, b) => topicOrder.indexOf(a.id) - topicOrder.indexOf(b.id));

    const chosenTF = shuffledTopics.map((tp) => {
      const pool = TF_BANK.filter((q) => q.topic === tp.id);
      return weightedPick(pool, tfWeight);
    });

    if (chosenTF.every((q) => !q.isTrue)) {
      const replaceIdx = Math.floor(Math.random() * 5);
      const tpId = chosenTF[replaceIdx].topic;
      const truePool = TF_BANK.filter((q) => q.topic === tpId && q.isTrue);
      if (truePool.length > 0) {
        chosenTF[replaceIdx] = weightedPick(truePool, tfWeight);
      }
    }

    const chosenWhy = weightedPick(WHY_BANK, (w) => (progress.whyLearned[w.id] ? 1 : 7));
    const mathIdx = (progress.genCount - 1) % MATH_ARCHETYPES.length;
    const mathProblem = MATH_ARCHETYPES[mathIdx].generate(useVariantMath);

    return {
      title: `ĐỀ THI TẠO MỚI #${progress.genCount} (CHUẨN CẤU TRÚC 10 ĐIỂM)`,
      meta: `Thuật toán phân tầng: Rải đều 5 chuyên đề ở Câu 1 (ưu tiên câu chưa làm / làm sai) • Câu 2: ${chosenWhy.source} • Câu 3: ${MATH_ARCHETYPES[mathIdx].shortName} (${mathProblem.badge})`,
      tfItems: chosenTF,
      whyItem: chosenWhy,
      mathProblem,
    };
  }

  function buildPresetExam(presetId, useVariantMath) {
    const p = PRESET_EXAMS.find((x) => x.id === presetId) || PRESET_EXAMS[0];
    const tfItems = p.tfIds.map((id) => TF_BANK.find((q) => q.id === id)).filter(Boolean);
    const whyItem = WHY_BANK.find((w) => w.id === p.whyId) || WHY_BANK[0];
    const mathProblem = MATH_ARCHETYPES[p.mathTypeIdx].generate(useVariantMath);
    return {
      title: p.name.toUpperCase(),
      meta: `Cấu trúc: Câu 1 (5 nhận định × 1,0đ = 5đ) • Câu 2 (Câu hỏi Vì sao = 2đ) • Câu 3 (${MATH_ARCHETYPES[p.mathTypeIdx].shortName} = 3đ)`,
      tfItems,
      whyItem,
      mathProblem,
    };
  }

  // =========================================================================
  // RENDER HELPERS
  // =========================================================================
  let currentExam = null;
  let examState = { tfPicks: {}, q2Score: 0, q3Checked: {} };

  const progressPill = document.getElementById("progress-pill");
  const presetSelect = document.getElementById("preset-select");
  const genExamBtn = document.getElementById("gen-exam-btn");
  const variantMathChk = document.getElementById("variant-math-chk");
  const revealAllBtn = document.getElementById("reveal-all-btn");
  const examMetaBar = document.getElementById("exam-meta-bar");
  const paperTitleEl = document.getElementById("paper-title");
  const examScoreEl = document.getElementById("exam-score");
  const examQ1List = document.getElementById("exam-q1-list");
  const examQ2Prompt = document.getElementById("exam-q2-prompt");
  const examQ2Body = document.getElementById("exam-q2-body");
  const examQ3Body = document.getElementById("exam-q3-body");

  function updateTopProgress() {
    const tfDone = Object.values(progress.tfStatus).filter((v) => v === "correct").length;
    const whyDone = Object.keys(progress.whyLearned).filter((k) => progress.whyLearned[k]).length;
    progressPill.textContent = `Đã nắm vững: ${tfDone} / ${TF_BANK.length} nhận định • ${whyDone} / ${WHY_BANK.length} câu Vì sao`;
  }

  function updateExamScore() {
    if (!currentExam) return;
    let score = 0;
    for (const q of currentExam.tfItems) {
      if (examState.tfPicks[q.id] === q.isTrue) score += 1;
    }
    score += examState.q2Score;

    const totalInputs = currentExam.mathProblem.inputs.length;
    const correctInputs = Object.values(examState.q3Checked).filter(Boolean).length;
    if (totalInputs > 0) {
      score += (correctInputs / totalInputs) * 3;
    }
    examScoreEl.textContent = `${score.toFixed(1).replace(".", ",")} / 10`;
  }

  function createTFCardDOM(q, indexLabel, isExamMode = false, defaultOpenExp = false) {
    const card = document.createElement("div");
    card.className = "tf-card";
    card.dataset.qid = q.id;

    const metaRow = document.createElement("div");
    metaRow.className = "tf-meta-row";

    const topicTag = document.createElement("span");
    topicTag.className = "tag";
    topicTag.textContent = q.topicName;
    metaRow.appendChild(topicTag);

    if (q.isRealExam) {
      const realTag = document.createElement("span");
      realTag.className = "tag tag-real";
      realTag.textContent = "Có trong ảnh đề thi thật";
      metaRow.appendChild(realTag);
    }

    const starBtn = document.createElement("button");
    starBtn.type = "button";
    const isSaved = Boolean(progress.tfSaved[q.id]);
    starBtn.className = `star-btn${isSaved ? " is-saved" : ""}`;
    starBtn.textContent = isSaved ? "★ Đã lưu" : "☆ Lưu";
    starBtn.addEventListener("click", () => {
      progress.tfSaved[q.id] = !progress.tfSaved[q.id];
      if (!progress.tfSaved[q.id]) delete progress.tfSaved[q.id];
      const now = Boolean(progress.tfSaved[q.id]);
      starBtn.className = `star-btn${now ? " is-saved" : ""}`;
      starBtn.textContent = now ? "★ Đã lưu" : "☆ Lưu";
      saveProgress();
    });
    metaRow.appendChild(starBtn);
    card.appendChild(metaRow);

    const stmtP = document.createElement("p");
    stmtP.className = "tf-stmt";
    stmtP.textContent = `${indexLabel}. ${q.statement}`;
    card.appendChild(stmtP);

    if (isExamMode) {
      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.className = "tf-note-input";
      noteInput.placeholder = "Tự gõ nhanh ý giải thích của bạn trước khi bấm Đúng/Sai (tùy chọn)...";
      card.appendChild(noteInput);
    }

    const actions = document.createElement("div");
    actions.className = "tf-actions";

    const btnTrue = document.createElement("button");
    btnTrue.type = "button";
    btnTrue.className = "choice-btn";
    btnTrue.textContent = "ĐÚNG";

    const btnFalse = document.createElement("button");
    btnFalse.type = "button";
    btnFalse.className = "choice-btn";
    btnFalse.textContent = "SAI";

    const btnShow = document.createElement("button");
    btnShow.type = "button";
    btnShow.className = "btn btn-ghost";
    btnShow.textContent = defaultOpenExp ? "Ẩn giải thích" : "Xem giải thích";

    const expBox = document.createElement("div");
    expBox.className = `tf-exp-box ${q.isTrue ? "exp-true" : "exp-false"}`;
    expBox.hidden = !defaultOpenExp;

    const ansStrong = document.createElement("strong");
    ansStrong.textContent = q.isTrue ? "Đáp án: ĐÚNG. " : "Đáp án: SAI. ";
    const expSpan = document.createElement("span");
    expSpan.textContent = q.explanation;
    expBox.append(ansStrong, expSpan);

    function handlePick(userBool) {
      const right = userBool === q.isTrue;
      card.classList.remove("is-correct-ans", "is-wrong-ans");
      card.classList.add(right ? "is-correct-ans" : "is-wrong-ans");

      btnTrue.className = "choice-btn";
      btnFalse.className = "choice-btn";
      if (userBool === true) {
        btnTrue.classList.add(right ? "picked-correct" : "picked-wrong");
      } else {
        btnFalse.classList.add(right ? "picked-correct" : "picked-wrong");
      }

      progress.tfStatus[q.id] = right ? "correct" : "wrong";
      saveProgress();

      expBox.hidden = false;
      btnShow.textContent = "Ẩn giải thích";
      if (isExamMode) {
        examState.tfPicks[q.id] = userBool;
        updateExamScore();
      }
    }

    btnTrue.addEventListener("click", () => handlePick(true));
    btnFalse.addEventListener("click", () => handlePick(false));
    btnShow.addEventListener("click", () => {
      expBox.hidden = !expBox.hidden;
      btnShow.textContent = expBox.hidden ? "Xem giải thích" : "Ẩn giải thích";
    });

    actions.append(btnTrue, btnFalse, btnShow);
    card.append(actions, expBox);
    return card;
  }

  function createMathBoxDOM(problem, isExamMode = false) {
    const wrap = document.createElement("div");

    const metaRow = document.createElement("div");
    metaRow.className = "tf-meta-row";
    const badge = document.createElement("span");
    badge.className = `tag ${problem.isVariant ? "tag-true" : "tag-real"}`;
    badge.textContent = problem.badge;
    metaRow.appendChild(badge);
    wrap.appendChild(metaRow);

    const promptP = document.createElement("p");
    promptP.className = "math-prompt";
    promptP.textContent = problem.prompt;
    wrap.appendChild(promptP);

    const reqTitle = document.createElement("strong");
    reqTitle.textContent = "Yêu cầu:";
    wrap.appendChild(reqTitle);

    const ul = document.createElement("ul");
    ul.className = "math-reqs";
    for (const r of problem.requirements) {
      const li = document.createElement("li");
      li.textContent = r;
      ul.appendChild(li);
    }
    wrap.appendChild(ul);

    const checkGrid = document.createElement("div");
    checkGrid.className = "math-check-grid";
    const inputEls = [];

    problem.inputs.forEach((inp, idx) => {
      const item = document.createElement("div");
      item.className = "math-input-item";
      const lbl = document.createElement("label");
      lbl.textContent = inp.label;
      const row = document.createElement("div");
      row.className = "math-input-row";
      const box = document.createElement("input");
      box.type = "text";
      box.inputMode = "decimal";
      box.className = "math-num-input";
      box.placeholder = "Nhập số...";
      const unit = document.createElement("span");
      unit.className = "unit-tag";
      unit.textContent = inp.unit;
      row.append(box, unit);
      item.append(lbl, row);
      checkGrid.appendChild(item);
      inputEls.push({ box, inp, idx });
    });
    wrap.appendChild(checkGrid);

    const btnRow = document.createElement("div");
    btnRow.className = "tf-actions";

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "btn btn-primary";
    checkBtn.textContent = "✓ Kiểm tra đáp số";

    const solBtn = document.createElement("button");
    solBtn.type = "button";
    solBtn.className = "btn btn-ghost";
    solBtn.textContent = "Xem lời giải chi tiết từng bước";

    const stepsBox = document.createElement("div");
    stepsBox.className = "math-steps";
    stepsBox.hidden = true;

    for (const st of problem.steps) {
      const b = document.createElement("div");
      b.className = "math-step-block";
      const h4 = document.createElement("h4");
      h4.textContent = st.title;
      const p = document.createElement("p");
      p.textContent = st.body;
      b.append(h4, p);
      stepsBox.appendChild(b);
    }

    function parseUserNum(val) {
      if (!val) return NaN;
      let s = val.trim().replace(/\s+/g, "");
      if (s.includes(",") && s.includes(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else if (s.includes(",")) {
        s = s.replace(",", ".");
      } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, "");
      }
      return Number(s);
    }

    checkBtn.addEventListener("click", () => {
      for (const { box, inp, idx } of inputEls) {
        const u = parseUserNum(box.value);
        const matchMain = !Number.isNaN(u) && Math.abs(u - inp.expected) <= Math.max(0.05, Math.abs(inp.expected) * 0.005);
        const matchAlt =
          inp.altExpected !== undefined &&
          !Number.isNaN(u) &&
          Math.abs(u - inp.altExpected) <= Math.max(0.05, Math.abs(inp.altExpected) * 0.005);
        const ok = matchMain || matchAlt;
        box.classList.remove("ok", "bad");
        box.classList.add(ok ? "ok" : "bad");
        if (isExamMode) {
          examState.q3Checked[idx] = ok;
        }
      }
      if (isExamMode) updateExamScore();
    });

    solBtn.addEventListener("click", () => {
      stepsBox.hidden = !stepsBox.hidden;
      solBtn.textContent = stepsBox.hidden ? "Xem lời giải chi tiết từng bước" : "Ẩn lời giải chi tiết";
    });

    btnRow.append(checkBtn, solBtn);
    wrap.append(btnRow, stepsBox);
    return wrap;
  }

  function renderExam(examObj) {
    currentExam = examObj;
    examState = { tfPicks: {}, q2Score: 0, q3Checked: {} };

    paperTitleEl.textContent = examObj.title;
    examMetaBar.textContent = examObj.meta;

    examQ1List.textContent = "";
    examObj.tfItems.forEach((q, i) => {
      examQ1List.appendChild(createTFCardDOM(q, i + 1, true, false));
    });

    const w = examObj.whyItem;
    examQ2Prompt.textContent = w.question;
    examQ2Body.textContent = "";

    const wTagRow = document.createElement("div");
    wTagRow.className = "tf-meta-row";
    const wSrcTag = document.createElement("span");
    wSrcTag.className = `tag ${w.isRealExam ? "tag-real" : ""}`;
    wSrcTag.textContent = w.source;
    wTagRow.appendChild(wSrcTag);
    examQ2Body.appendChild(wTagRow);

    const ta = document.createElement("textarea");
    ta.className = "why-textarea";
    ta.placeholder = "Gạch nhanh các ý chính trả lời câu hỏi Vì sao vào đây để tự kiểm tra trí nhớ...";
    examQ2Body.appendChild(ta);

    const wBtnRow = document.createElement("div");
    wBtnRow.className = "tf-actions";
    const showWhyBtn = document.createElement("button");
    showWhyBtn.type = "button";
    showWhyBtn.className = "btn btn-ghost";
    showWhyBtn.textContent = "Xem dàn ý chấm điểm & Đáp án mẫu";
    wBtnRow.appendChild(showWhyBtn);
    examQ2Body.appendChild(wBtnRow);

    const wSol = document.createElement("div");
    wSol.className = "why-solution";
    wSol.hidden = true;

    const h4Key = document.createElement("h4");
    h4Key.textContent = "Các ý cốt lõi cần nêu đủ để đạt trọn 2,0 điểm:";
    const ulKey = document.createElement("ul");
    for (const kp of w.keyPoints) {
      const li = document.createElement("li");
      li.textContent = kp;
      ulKey.appendChild(li);
    }
    const fullP = document.createElement("p");
    fullP.className = "why-full-p";
    fullP.textContent = `Bài viết hoàn chỉnh: ${w.fullAnswer}`;

    const gradeRow = document.createElement("div");
    gradeRow.className = "self-grade-row";
    const gLbl = document.createElement("span");
    gLbl.className = "muted-label";
    gLbl.textContent = "Tự chấm Câu 2:";
    gradeRow.appendChild(gLbl);

    [
      { pts: 0, text: "Chưa nhớ (0đ)" },
      { pts: 1, text: "Nhớ được một nửa (1đ)" },
      { pts: 2, text: "Đủ ý chuẩn (2đ)" },
    ].forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.textContent = opt.text;
      b.addEventListener("click", () => {
        examState.q2Score = opt.pts;
        if (opt.pts === 2) {
          progress.whyLearned[w.id] = true;
          saveProgress();
        }
        for (const sib of gradeRow.querySelectorAll(".pill")) sib.classList.remove("is-active");
        b.classList.add("is-active");
        updateExamScore();
      });
      gradeRow.appendChild(b);
    });

    wSol.append(h4Key, ulKey, fullP, gradeRow);
    examQ2Body.appendChild(wSol);

    showWhyBtn.addEventListener("click", () => {
      wSol.hidden = !wSol.hidden;
    });

    examQ3Body.textContent = "";
    examQ3Body.appendChild(createMathBoxDOM(examObj.mathProblem, true));

    updateExamScore();
  }

  function initExamTab() {
    for (const p of PRESET_EXAMS) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.name;
      presetSelect.appendChild(opt);
    }

    presetSelect.addEventListener("change", () => {
      if (presetSelect.value === "__generated__") return;
      renderExam(buildPresetExam(presetSelect.value, variantMathChk.checked));
    });

    genExamBtn.addEventListener("click", () => {
      let genOpt = presetSelect.querySelector('option[value="__generated__"]');
      if (!genOpt) {
        genOpt = document.createElement("option");
        genOpt.value = "__generated__";
        presetSelect.prepend(genOpt);
      }
      const ex = generateAlgorithmicExam(variantMathChk.checked);
      genOpt.textContent = `Đề tự tạo #${progress.genCount}`;
      presetSelect.value = "__generated__";
      renderExam(ex);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    variantMathChk.addEventListener("change", () => {
      if (!currentExam) return;
      const typeObj = MATH_ARCHETYPES.find((m) => m.id === currentExam.mathProblem.typeId);
      if (typeObj) {
        currentExam.mathProblem = typeObj.generate(variantMathChk.checked);
        examState.q3Checked = {};
        examQ3Body.textContent = "";
        examQ3Body.appendChild(createMathBoxDOM(currentExam.mathProblem, true));
        updateExamScore();
      }
    });

    revealAllBtn.addEventListener("click", () => {
      document.querySelectorAll("#tab-exam .tf-exp-box, #tab-exam .why-solution, #tab-exam .math-steps").forEach((el) => {
        el.hidden = false;
      });
    });

    renderExam(buildPresetExam(PRESET_EXAMS[0].id, false));
  }

  // =========================================================================
  // TAB 2: ÔN TỪNG PHẦN — HIỆN NGUYÊN DÃY DÀI LUÔN (CONTINUOUS LONG LIST)
  // =========================================================================
  const practiceState = {
    tfTopic: "all",
    tfStatus: "all",
    tfShowAllExp: false,
    tfList: [...TF_BANK],

    whyFilter: "all",
    whyShowAll: false,

    mathFilterId: "all", // "all" hoặc "m1".."m6"
    mathAllVariant: false,
  };

  const tfTopicSelect = document.getElementById("tf-topic-select");
  const tfStatusPills = document.getElementById("tf-status-pills");
  const tfCountLabel = document.getElementById("tf-count-label");
  const tfPracticeArea = document.getElementById("tf-practice-area");
  const tfToggleAllExpBtn = document.getElementById("tf-toggle-all-exp");

  function filterTFList(shuffle = false) {
    let arr = TF_BANK.filter((q) => {
      if (practiceState.tfTopic !== "all" && q.topic !== practiceState.tfTopic) return false;
      const st = progress.tfStatus[q.id];
      if (practiceState.tfStatus === "unseen" && st) return false;
      if (practiceState.tfStatus === "wrong" && st !== "wrong") return false;
      if (practiceState.tfStatus === "real" && !q.isRealExam) return false;
      if (practiceState.tfStatus === "saved" && !progress.tfSaved[q.id]) return false;
      return true;
    });
    if (shuffle) {
      arr = [...arr].sort(() => Math.random() - 0.5);
    }
    practiceState.tfList = arr;
    renderTFPractice();
  }

  function renderTFPractice() {
    const list = practiceState.tfList;
    tfCountLabel.textContent = `Hiển thị nguyên danh sách: ${list.length} / ${TF_BANK.length} câu nhận định`;
    tfPracticeArea.textContent = "";

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "content-card";
      empty.textContent = "Không có câu nào trong bộ lọc này.";
      tfPracticeArea.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach((q, idx) => {
      frag.appendChild(createTFCardDOM(q, idx + 1, false, practiceState.tfShowAllExp));
    });
    tfPracticeArea.appendChild(frag);
  }

  // Sub 2: Nguyên dãy dài Câu hỏi Vì sao
  const whyPracticeArea = document.getElementById("why-practice-area");
  const whyToggleAllBtn = document.getElementById("why-toggle-all-btn");

  function getFilteredWhy() {
    return WHY_BANK.filter((w) => {
      if (practiceState.whyFilter === "orig" && !w.source.startsWith("Tài liệu gốc")) return false;
      if (practiceState.whyFilter === "unlearned" && progress.whyLearned[w.id]) return false;
      return true;
    });
  }

  function createWhyCardDOM(w, defaultOpen = false) {
    const box = document.createElement("div");
    box.className = "content-card";

    const meta = document.createElement("div");
    meta.className = "tf-meta-row";
    const tag = document.createElement("span");
    tag.className = `tag ${w.isRealExam ? "tag-real" : ""}`;
    tag.textContent = w.source;
    meta.appendChild(tag);

    const learned = Boolean(progress.whyLearned[w.id]);
    const learnBtn = document.createElement("button");
    learnBtn.type = "button";
    learnBtn.className = `star-btn${learned ? " is-saved" : ""}`;
    learnBtn.textContent = learned ? "✓ Đã thuộc" : "Đánh dấu đã thuộc";
    learnBtn.addEventListener("click", () => {
      progress.whyLearned[w.id] = !progress.whyLearned[w.id];
      if (!progress.whyLearned[w.id]) delete progress.whyLearned[w.id];
      saveProgress();
      renderWhyPractice();
    });
    meta.appendChild(learnBtn);
    box.appendChild(meta);

    const h3 = document.createElement("h3");
    h3.className = "why-title";
    h3.textContent = `Câu ${w.num}: ${w.question}`;
    box.appendChild(h3);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn btn-ghost";
    toggleBtn.textContent = defaultOpen ? "Ẩn lời giải" : "Hiện dàn ý & Lời giải";

    const sol = document.createElement("div");
    sol.className = "why-solution";
    sol.hidden = !defaultOpen;

    const h4 = document.createElement("h4");
    h4.textContent = "Ý chính chốt điểm:";
    const ul = document.createElement("ul");
    for (const kp of w.keyPoints) {
      const li = document.createElement("li");
      li.textContent = kp;
      ul.appendChild(li);
    }
    const fp = document.createElement("p");
    fp.className = "why-full-p";
    fp.textContent = `Trình bày hoàn chỉnh: ${w.fullAnswer}`;
    sol.append(h4, ul, fp);

    toggleBtn.addEventListener("click", () => {
      sol.hidden = !sol.hidden;
      toggleBtn.textContent = sol.hidden ? "Hiện dàn ý & Lời giải" : "Ẩn lời giải";
    });

    box.append(toggleBtn, sol);
    return box;
  }

  function renderWhyPractice() {
    const list = getFilteredWhy();
    whyPracticeArea.textContent = "";
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "content-card";
      empty.textContent = "Bạn đã thuộc hết tất cả các câu trong mục này!";
      whyPracticeArea.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const w of list) {
      frag.appendChild(createWhyCardDOM(w, practiceState.whyShowAll));
    }
    whyPracticeArea.appendChild(frag);
  }

  // Sub 3: Nguyên dãy dài cả 6 Dạng Toán (hoặc lọc theo 1 dạng)
  const mathTypeTabs = document.getElementById("math-type-tabs");
  const mathDrillArea = document.getElementById("math-drill-area");

  function createSingleMathCard(arch, useVariant) {
    const card = document.createElement("div");
    card.className = "content-card";

    const headRow = document.createElement("div");
    headRow.className = "math-card-head";

    const h3 = document.createElement("h3");
    h3.textContent = arch.title;

    const btnGroup = document.createElement("div");
    btnGroup.className = "pill-group";

    const origBtn = document.createElement("button");
    origBtn.type = "button";
    origBtn.className = "btn btn-ghost";
    origBtn.textContent = "Đề gốc";

    const genBtn = document.createElement("button");
    genBtn.type = "button";
    genBtn.className = "btn btn-primary";
    genBtn.textContent = "🎲 Đổi số liệu mới";

    btnGroup.append(origBtn, genBtn);
    headRow.append(h3, btnGroup);
    card.appendChild(headRow);

    const bodySlot = document.createElement("div");
    bodySlot.appendChild(createMathBoxDOM(arch.generate(useVariant), false));
    card.appendChild(bodySlot);

    origBtn.addEventListener("click", () => {
      bodySlot.textContent = "";
      bodySlot.appendChild(createMathBoxDOM(arch.generate(false), false));
    });

    genBtn.addEventListener("click", () => {
      bodySlot.textContent = "";
      bodySlot.appendChild(createMathBoxDOM(arch.generate(true), false));
    });

    return card;
  }

  function renderMathList() {
    mathDrillArea.textContent = "";
    const list =
      practiceState.mathFilterId === "all"
        ? MATH_ARCHETYPES
        : MATH_ARCHETYPES.filter((m) => m.id === practiceState.mathFilterId);

    const frag = document.createDocumentFragment();
    for (const arch of list) {
      frag.appendChild(createSingleMathCard(arch, practiceState.mathAllVariant));
    }
    mathDrillArea.appendChild(frag);
  }

  function initPracticeTab() {
    document.querySelectorAll(".sub-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".sub-tab").forEach((b) => b.classList.toggle("is-active", b === btn));
        const target = btn.dataset.sub;
        document.getElementById("sub-tf").hidden = target !== "tf";
        document.getElementById("sub-why").hidden = target !== "why";
        document.getElementById("sub-math").hidden = target !== "math";
      });
    });

    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = `Tất cả chuyên đề (${TF_BANK.length} câu)`;
    tfTopicSelect.appendChild(allOpt);
    for (const tp of TOPICS) {
      const cnt = TF_BANK.filter((q) => q.topic === tp.id).length;
      const opt = document.createElement("option");
      opt.value = tp.id;
      opt.textContent = `${tp.name} (${cnt})`;
      tfTopicSelect.appendChild(opt);
    }

    tfTopicSelect.addEventListener("change", () => {
      practiceState.tfTopic = tfTopicSelect.value;
      filterTFList(false);
    });

    tfStatusPills.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-status]");
      if (!b) return;
      practiceState.tfStatus = b.dataset.status;
      tfStatusPills.querySelectorAll(".pill").forEach((p) => p.classList.toggle("is-active", p === b));
      filterTFList(false);
    });

    tfToggleAllExpBtn.addEventListener("click", () => {
      practiceState.tfShowAllExp = !practiceState.tfShowAllExp;
      tfToggleAllExpBtn.textContent = practiceState.tfShowAllExp ? "Ẩn tất cả đáp án" : "Hiện tất cả đáp án";
      renderTFPractice();
    });

    document.getElementById("tf-shuffle-btn").addEventListener("click", () => filterTFList(true));
    document.getElementById("tf-reset-btn").addEventListener("click", () => {
      for (const q of practiceState.tfList) {
        delete progress.tfStatus[q.id];
      }
      saveProgress();
      renderTFPractice();
    });

    // Why controls
    document.getElementById("why-filter-pills").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-wfilter]");
      if (!b) return;
      practiceState.whyFilter = b.dataset.wfilter;
      document.querySelectorAll("#why-filter-pills .pill").forEach((p) => p.classList.toggle("is-active", p === b));
      renderWhyPractice();
    });

    whyToggleAllBtn.addEventListener("click", () => {
      practiceState.whyShowAll = !practiceState.whyShowAll;
      whyToggleAllBtn.textContent = practiceState.whyShowAll ? "Ẩn tất cả lời giải" : "Hiện tất cả lời giải";
      renderWhyPractice();
    });

    // Math filter pills (default: Tất cả 6 dạng)
    const allMathPill = document.createElement("button");
    allMathPill.type = "button";
    allMathPill.className = "pill is-active";
    allMathPill.dataset.mid = "all";
    allMathPill.textContent = "Tất cả 6 dạng";
    mathTypeTabs.appendChild(allMathPill);

    MATH_ARCHETYPES.forEach((arch) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.dataset.mid = arch.id;
      b.textContent = arch.shortName;
      mathTypeTabs.appendChild(b);
    });

    mathTypeTabs.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-mid]");
      if (!b) return;
      practiceState.mathFilterId = b.dataset.mid;
      mathTypeTabs.querySelectorAll(".pill").forEach((p) => p.classList.toggle("is-active", p === b));
      renderMathList();
    });

    document.getElementById("math-regen-all-btn").addEventListener("click", () => {
      practiceState.mathAllVariant = true;
      renderMathList();
    });

    document.getElementById("math-orig-all-btn").addEventListener("click", () => {
      practiceState.mathAllVariant = false;
      renderMathList();
    });

    filterTFList(false);
    renderWhyPractice();
    renderMathList();
  }

  // =========================================================================
  // TAB 3: TRA CỨU NHANH (KHỚP ĐÚNG TỪ / CỤM TỪ)
  // =========================================================================
  function stripAcc(s) {
    return (s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  function padWordsAcc(s) {
    const c = (s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return c ? ` ${c} ` : " ";
  }

  function padWordsPlain(s) {
    const c = stripAcc(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return c ? ` ${c} ` : " ";
  }

  const LOOKUP_INDEX = [
    ...TF_BANK.map((q) => ({
      kind: "tf",
      isTrue: q.isTrue,
      answerText: `${q.isTrue ? "ĐÚNG" : "SAI"} — ${q.explanation}`,
      questionText: q.statement,
      padAcc: padWordsAcc(q.statement),
      padPlain: padWordsPlain(q.statement),
      wordsAcc: new Set(padWordsAcc(q.statement).trim().split(" ").filter(Boolean)),
      wordsPlain: new Set(padWordsPlain(q.statement).trim().split(" ").filter(Boolean)),
    })),
    ...WHY_BANK.map((w) => ({
      kind: "why",
      answerText: w.fullAnswer,
      questionText: w.question,
      padAcc: padWordsAcc(w.question),
      padPlain: padWordsPlain(w.question),
      wordsAcc: new Set(padWordsAcc(w.question).trim().split(" ").filter(Boolean)),
      wordsPlain: new Set(padWordsPlain(w.question).trim().split(" ").filter(Boolean)),
    })),
  ];

  function initLookupTab() {
    const lkInput = document.getElementById("lookup-input");
    const lkClear = document.getElementById("lookup-clear");
    const lkResults = document.getElementById("lookup-results");

    function runLookup() {
      const raw = lkInput.value.trim();
      lkClear.hidden = raw.length === 0;
      lkResults.textContent = "";
      if (!raw) return;

      const hasAcc = raw.toLowerCase() !== stripAcc(raw).toLowerCase();
      const qPad = hasAcc ? padWordsAcc(raw) : padWordsPlain(raw);
      const tokens = qPad.trim().split(" ").filter(Boolean);
      if (!tokens.length) return;

      const phraseHits = [];
      const wordHits = [];

      for (const it of LOOKUP_INDEX) {
        const tPad = hasAcc ? it.padAcc : it.padPlain;
        const tWords = hasAcc ? it.wordsAcc : it.wordsPlain;
        if (tPad.includes(qPad)) {
          phraseHits.push(it);
        } else if (tokens.length > 1 && tokens.every((t) => tWords.has(t))) {
          wordHits.push(it);
        }
      }

      const hits = phraseHits.length ? phraseHits : wordHits;
      if (!hits.length) {
        const msg = document.createElement("div");
        msg.className = "muted-label";
        msg.textContent = "Không tìm thấy câu khớp đúng từ này.";
        lkResults.appendChild(msg);
        return;
      }

      for (const h of hits.slice(0, 20)) {
        const card = document.createElement("div");
        card.className = "lk-hit";

        const ans = document.createElement("div");
        ans.className = `lk-ans ${h.kind === "why" ? "is-w" : h.isTrue ? "is-t" : "is-f"}`;
        ans.textContent = h.answerText;

        const q = document.createElement("p");
        q.className = "lk-q";
        q.textContent = h.questionText;

        card.append(ans, q);
        lkResults.appendChild(card);
      }
    }

    lkInput.addEventListener("input", runLookup);
    lkClear.addEventListener("click", () => {
      lkInput.value = "";
      runLookup();
      lkInput.focus();
    });

    document.addEventListener("keydown", (e) => {
      const lookupSection = document.getElementById("tab-lookup");
      if (lookupSection.hidden) return;
      if (e.key === "Escape") {
        lkInput.value = "";
        runLookup();
        lkInput.focus();
      }
    });
  }

  // Main Tab Navigation
  document.querySelectorAll(".nav-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("is-active", b === tabBtn));
      const target = tabBtn.dataset.tab;
      document.getElementById("tab-exam").hidden = target !== "exam";
      document.getElementById("tab-practice").hidden = target !== "practice";
      document.getElementById("tab-lookup").hidden = target !== "lookup";
      if (target === "lookup") {
        document.getElementById("lookup-input").focus();
      }
    });
  });

  // Boot
  updateTopProgress();
  initExamTab();
  initPracticeTab();
  initLookupTab();
})();
