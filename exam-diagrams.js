const ExamDiagrams = (() => {
  const colors = {blue:"#215a8c", teal:"#137362", warm:"#9a501a", muted:"#5d6f82", grid:"#c6d9ea"};
  const {blue,teal,warm,muted,grid} = colors;

  function label(x,y,value,{anchor="middle",color=blue,size=22,weight=650}={}) {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}">${esc(value)}</text>`;
  }
  function path(d,{stroke=blue,width=3,dash="", fill="none"}={}) {
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash?'stroke-dasharray="'+dash+'"':""}/>`;
  }
  function line(x,y,toX,toY,options) {
    return path(`M${x} ${y} L${toX} ${toY}`,options);
  }
  function arrow(x,y,toX,toY,color=blue) {
    const angle=Math.atan2(toY-y,toX-x);
    const head=11;
    const p=(offset)=>[toX-head*Math.cos(angle+offset),toY-head*Math.sin(angle+offset)];
    const [lx,ly]=p(.55), [rx,ry]=p(-.55);
    return path(`M${x} ${y} L${toX} ${toY} M${lx} ${ly} L${toX} ${toY} L${rx} ${ry}`,{stroke:color});
  }
  function dot(x,y,r=5,color=teal) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  }
  function bar(x,y,w,h,color) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}"/>`;
  }

  function normal() {
    const x=z=>300+78*z;
    const y=z=>205-136*Math.exp(-z*z/2);
    const curve=(lo,hi)=>Array.from({length:81},(_,i)=>{
      const z=lo+(hi-lo)*i/80;
      return `${i?"L":"M"}${x(z).toFixed(1)} ${y(z).toFixed(1)}`;
    }).join(" ");
    return path(curve(-2,2)+` L${x(2)} 205 L${x(-2)} 205 Z`,{stroke:"none",fill:"#a6dfcf"})
      +path(curve(-3.3,3.3))
      +line(27,205,573,205,{stroke:muted})
      +[-2,0,2].map(z=>line(x(z),y(z),x(z),209,{stroke:z?teal:muted,width:2,dash:"5 5"})
        +label(x(z),238,`${(50+1.5*z).toFixed(1)}g`)
        +label(x(z),265,z===0?"平均":z<0?"−2σ":"＋2σ",{color:muted,size:20})).join("")
      +label(300,35,"面積 約95.4%",{color:teal,size:25})
      +label(88,185,"約2.3%",{color:muted,size:19})
      +label(512,185,"約2.3%",{color:muted,size:19});
  }
  function search() {
    const lengths=[16,8,4,2], left=145, width=26;
    return lengths.map((count,row)=>{
      const y=36+row*66;
      return label(118,y+23,`${count}件`,{anchor:"end"})
        +Array.from({length:count},(_,i)=>
          bar(left+i*width,y,22,32,i===Math.floor(count/2)-1?warm:i<count/2?teal:"#afc7db")
        ).join("")
        +(row<3?arrow(left+(count/4)*width-2,y+35,left+(count/4)*width-2,y+58,teal):"");
    }).join("")+label(370,275,"橙の位置と比較し、候補を半分に絞る",{color:muted,size:20});
  }
  function stackQueue() {
    const tokens=(values,x,y,dx,dy)=>values.map((value,i)=>{
      const cx=x+i*dx, cy=y+i*dy;
      return dot(cx,cy,19,value==="D"?teal:blue)+label(cx,cy+7,value,{color:"#fff",size:21});
    }).join("");
    return label(124,31,"スタック")+label(416,31,"キュー")
      +path("M88 81 V270 H160 V81",{stroke:muted})
      +tokens(["D","C","B","A"],124,106,0,45)
      +arrow(124,79,124,53,teal)
      +path("M156 60 C225 52 275 93 283 150",{stroke:teal,dash:"6 6"})
      +arrow(278,122,283,150,teal)
      +path("M294 158 H524 M294 226 H524",{stroke:muted})
      +tokens(["A","B","C","D"],321,192,56,0)
      +arrow(516,192,564,192,teal)
      +label(289,103,"D → C → B → A",{color:teal})
      +label(308,254,"末尾",{color:muted,size:20})+label(520,254,"先頭",{color:muted,size:20});
  }
  function cache() {
    return label(82,135,"参照100回")
      +path("M145 128 H198 V65 H250 M198 128 V196 H250",{stroke:muted})
      +arrow(228,65,253,65,teal)+arrow(228,196,253,196,warm)
      +label(404,46,"ヒット80回 × 10 ns",{color:teal})
      +bar(263,65,144,26,"#78c6b0")+label(416,85,"800 ns",{anchor:"start",color:teal})
      +label(404,177,"ミス20回 × 60 ns",{color:warm})
      +bar(263,196,216,26,"#e8ad77")+label(489,216,"1,200 ns",{anchor:"start",color:warm})
      +label(348,275,"合計2,000 ns ÷ 100回 ＝ 20 ns",{color:blue,size:24});
  }
  function parallel() {
    return line(50,135,137,135)+line(463,135,550,135)
      +path("M137 135 V65 H229 M371 65 H463 V135 M137 135 V205 H229 M371 205 H463 V135")
      +line(229,65,371,65,{stroke:teal,width:6})
      +line(229,205,278,205,{stroke:warm})+line(322,205,371,205,{stroke:warm})
      +line(278,205,313,179,{stroke:warm})+dot(278,205,5,warm)+dot(322,205,5,warm)
      +label(300,50,"1号機 稼働",{color:teal})
      +label(300,236,"2号機 停止",{color:warm})
      +dot(137,135,6,blue)+dot(463,135,6,blue)+dot(550,135,8,teal)
      +label(300,112,"上の経路がつながる",{color:teal,size:20})
      +label(300,275,"上下とも切れた場合だけ全体が停止",{color:muted});
  }
  function er() {
    return label(90,36,"学生")+label(300,36,"履修")+label(510,36,"科目")
      +line(117,108,273,83,{stroke:teal})+line(117,108,273,142,{stroke:teal})
      +line(117,215,273,202,{stroke:blue})
      +line(327,83,483,108,{stroke:teal})+line(327,142,483,215,{stroke:teal})
      +line(327,202,483,108,{stroke:blue})
      +[[90,108,"S01"],[90,215,"S02"],[300,83,"①"],[300,142,"②"],[300,202,"③"],[510,108,"C01"],[510,215,"C02"]].map(([x,y,t])=>
        dot(x,y,26,x===300?teal:blue)+label(x,y+7,t,{color:"#fff",size:19})
      ).join("")+label(300,263,"① S01–C01　② S01–C02　③ S02–C01",{color:muted,size:20});
  }
  function transmission() {
    const left=166, size=39;
    const segments=(y,colorForIndex)=>Array.from({length:10},(_,i)=>bar(left+i*size,y,size-3,27,colorForIndex(i))).join("");
    return label(145,76,"公称",{anchor:"end"})+segments(53,()=>"#aec7dc")
      +label(145,137,"実効",{anchor:"end"})+segments(114,i=>i<6?teal:"#dce9f3")
      +label(362,44,"100 Mbps",{color:muted})+label(281,106,"60 Mbps",{color:teal})
      +label(300,195,"450 MB × 8 ＝ 3,600 Mbit")
      +line(115,207,485,207,{stroke:blue})
      +label(300,238,"60 Mbit／秒",{color:teal})
      +label(300,275,"＝ 60秒",{color:teal,size:25});
  }
  function schedule() {
    const left=120, scale=51, pos=day=>left+day*scale;
    const stages=[[0,3,65,"A",blue],[3,7,65,"C",blue],[0,2,127,"B",blue],[2,8,127,"D",teal],[3,8,211,"E",teal]];
    const links=path(`M${pos(2)} 151 V181 H${pos(3)} V208 M${pos(3)} 91 V208`,{stroke:warm,width:3,dash:"5 4"})
      +arrow(pos(3),193,pos(3),210,warm);
    return Array.from({length:9},(_,d)=>line(pos(d),44,pos(d),248,{stroke:grid,width:1})
      +label(pos(d),272,String(d),{color:muted,size:20})).join("")
      +label(103,88,"A・C",{anchor:"end"})+label(103,150,"B・D",{anchor:"end"})
      +label(103,233,"E",{anchor:"end"})+label(551,272,"日",{color:muted,size:20})
      +stages.map(([start,end,y,t,color])=>bar(pos(start),y,(end-start)*scale,31,color)
        +label((pos(start)+pos(end))/2,y+23,`${t}  ${end-start}日`,{color:"#fff",size:21})).join("")
      +links+label(pos(3)+15,195,"両方が終わる3日目",{anchor:"start",color:warm,size:20})
      +label(pos(8),30,"全体完了",{color:teal});
  }
  function lidar() {
    return dot(96,155,25,blue)+dot(503,155,38,"#a8c2da")
      +path("M121 127 Q300 39 470 124",{stroke:teal,width:4})
      +arrow(435,110,470,124,teal)
      +path("M471 185 Q302 269 121 185",{stroke:blue,width:4,dash:"7 6"})
      +arrow(153,199,121,185,blue)
      +label(95,210,"センサー")+label(503,218,"物体")
      +label(300,63,"レーザー光を送る",{color:teal})+label(300,260,"反射光が戻る")
      +label(300,163,"往復時間 × 光速 ÷ 2",{color:warm,size:24});
  }
  function pairs() {
    const nodes=[...Array.from({length:8},(_,i)=>[64+i*66,82]),[200,221],[400,221]];
    const first=nodes.slice(0,8).map(([x,y])=>line(x,y,200,221,{stroke:"#6db6aa",width:2})+line(x,y,400,221,{stroke:"#79a2c8",width:2})).join("");
    return label(300,32,"既存8人")
      +first+line(200,221,400,221,{stroke:warm,width:4,dash:"7 5"})
      +nodes.map(([x,y],i)=>dot(x,y,i<8?19:25,i<8?blue:teal)+label(x,y+7,i<8?String(i+1):i===8?"A":"B",{color:"#fff",size:20})).join("")
      +label(300,265,"追加された線  8 ＋ 8 ＋ 1 ＝ 17本",{color:teal,size:24});
  }
  function breakeven() {
    return arrow(90,241,550,241,muted)+arrow(90,241,90,26,muted)
      +path("M90 241 L309 133 L90 197.8 Z",{stroke:"none",fill:"#f5d7be"})
      +path("M90 241 L500 38.8",{stroke:blue,width:4})
      +path("M90 197.8 L500 76.5",{stroke:teal,width:4})
      +line(90,133,309,133,{stroke:muted,width:2,dash:"5 5"})
      +line(309,133,309,244,{stroke:muted,width:2,dash:"5 5"})
      +dot(309,133,7,warm)+dot(90,197.8,5,teal)
      +label(76,29,"金額",{anchor:"end",color:muted,size:19})
      +label(521,271,"販売個数",{color:muted,size:19})
      +label(74,138,"1,000万",{anchor:"end",size:17})
      +label(76,204,"400万",{anchor:"end",size:18})
      +label(309,267,"10,000個",{size:20})
      +label(375,153,"損益分岐点",{anchor:"start",color:warm,size:23})
      +label(474,31,"売上高",{color:blue,size:20})
      +label(494,110,"総費用",{color:teal,size:20})
      +label(148,200,"赤字",{color:warm,size:17});
  }

  const diagrams = {
    2:[normal,"正規分布の中央95.4%","塗った面積が47.0g〜53.0gに入る割合。左右の範囲外を合わせると約4.6%。"],
    4:[search,"二分探索で候補が減る様子","16件から始め、比較のたびに残る候補が約8、4、2件と減る例。"],
    5:[stackQueue,"スタックからキューへのデータ移動","上から取り出したDをキューの末尾側から入れる。Dは先に入ったので、先頭から最初に出る。"],
    9:[cache,"100回のアクセスに換算した重み付き平均","80回のヒットで800 ns、20回のミスで1,200 ns。合計を100回で割る。棒の長さは合計時間に比例。"],
    11:[parallel,"並列サーバの稼働経路","2号機が停止していても、1号機の経路で全体は稼働する。"],
    18:[er,"中間テーブルがつなぐ学生と科目","S01の線は2つの履修行へ伸びる。C01にはS01とS02に対応する2行がつながる。"],
    23:[transmission,"利用可能な帯域と転送時間","公称100 Mbpsのうち有効なのは6割の60 Mbps。3,600 Mbitを60 Mbit／秒で割る。"],
    41:[schedule,"並行作業の工程と合流","Bは2日目、Aは3日目に完了。両方を待つEは3日目から5日かかり、Dと同じ8日目に完了する。"],
    51:[lidar,"レーザー光の往復","測定した時間は往復の時間。光速を掛けて2で割るとセンサーから物体までの距離になる。"],
    54:[pairs,"増員で追加される打合せの組","新人A・Bそれぞれから既存8人へ8本ずつ。新人同士の線が1本で、合計17本。"],
    55:[breakeven,"売上高と総費用の交点","販売数が0でも総費用は固定費400万円。10,000個で両線が交わり、売上高は1,000万円。"]
  };

  return {
    render(n) {
      const diagram=diagrams[n];
      if(!diagram) return "";
      const [draw,title,description]=diagram;
      return `<div class="exam-diagram"><div class="exam-diagram-scroll" tabindex="0" role="region" aria-label="${esc(title)}">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 290" role="img" aria-labelledby="diagram-title-${n} diagram-desc-${n}">
          <title id="diagram-title-${n}">${esc(title)}</title>
          <desc id="diagram-desc-${n}">${esc(description)}</desc>
          ${draw()}
        </svg></div><p class="exam-diagram-caption">${esc(description)}</p></div>`;
    }
  };
})();
