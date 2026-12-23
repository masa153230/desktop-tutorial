/* やさしい問題の追加ぶん（Part 5・2・3・4・7）。すべてオリジナル。レベル1が中心で、レベル2が少し
 * P5: レベル|分野|問題文|正解;誤1;誤2;誤3|解説
 * P2: レベル|問いかけ|正解|誤1|誤2|解説
 * P5 と P2 は、並び順がそのまま id（y5.0…、y2.0…）になる。足すのは末尾だけ。直すときは、その行を書き換える
 * P2 の録音は、先頭から8問ずつ1つの束になる（voice/lines.js）。1つの束の中は、同じ2人の声で通す
 */
const EASY = {
P5: `
# 語彙
1|語彙|Please ------- the door when you leave the room.|close;arrive;agree;happen|後ろに the door（目的語）がある。目的語をそのまま取れるのは close（閉める）だけ。訳：部屋を出るときは、ドアを閉めてください。
1|語彙|We need to ------- a taxi to the airport.|take;make;do;give|take a taxi で「タクシーに乗る」。乗り物に乗るときの動詞は take。訳：空港までタクシーに乗る必要がある。
1|語彙|Your order will ------- at your house tomorrow morning.|arrive;bring;send;carry|後ろに目的語がなく at が続くので、arrive（届く）。bring・send・carry は「何を」が必要。訳：ご注文の品は、明日の朝お宅に届きます。
1|語彙|Can you ------- me the way to the station?|tell;say;speak;talk|「人に〜を教える」は tell 人 〜。say・speak・talk は、すぐ後ろに me を置けない。訳：駅までの道を教えてくれますか。
1|語彙|I'd like to ------- an appointment with Dr. Allen.|make;do;go;speak|make an appointment で「（医者などの）予約をとる」。訳：アレン先生の予約をとりたいのですが。
1|語彙|The bus was full, so we had to ------- for the next one.|wait;arrive;catch;sit|wait for 〜 で「〜を待つ」。catch（乗る）は for がいらない。訳：バスが満員だったので、次のバスを待たなければならなかった。
1|語彙|This box is too ------- for one person to carry.|heavy;simple;quiet;busy|「1人では運べない」理由になるのは heavy（重い）。too 〜 to … は「〜すぎて…できない」。訳：この箱は重すぎて、1人では運べない。
1|語彙|Mr. Cole is on ------- this week and will be back on Monday.|vacation;weekend;airport;restaurant|on vacation で「休暇中」。訳：コールさんは今週は休暇中で、月曜日に戻ります。
1|語彙|Please turn off the ------- before you leave the office.|lights;chairs;walls;papers|turn off（消す）の相手になるのは lights（明かり）。訳：退社する前に、明かりを消してください。
1|語彙|The restaurant is very -------, so you should make a reservation.|popular;impossible;careful;empty|「だから予約したほうがいい」につながるのは popular（人気がある）。empty（空いている）なら予約はいらない。訳：そのレストランはとても人気があるので、予約したほうがいい。
1|語彙|You can pay in ------- or by credit card.|cash;price;bank;bill|pay in cash で「現金で払う」。カード払いは by credit card。訳：お支払いは、現金でもクレジットカードでもできます。
1|語彙|There was a ------- in the bill, so we called the hotel.|mistake;discussion;reason;reply|請求書（bill）を見てホテルに電話した → 中に mistake（間違い）があった。訳：請求書に間違いがあったので、ホテルに電話した。
1|語彙|Please keep your ------- in case you want to return the shoes.|receipt;recipe;reservation;reply|返品に必要なのは receipt（レシート）。recipe（料理のレシピ）と形が似ているので注意。訳：靴を返品したくなったときのために、レシートを取っておいてください。
1|語彙|The train was so ------- that we could not find any seats.|crowded;comfortable;quiet;empty|「席が見つからなかった」ほど crowded（混んでいる）。so 〜 that … は「とても〜なので…」。訳：電車がとても混んでいたので、席が見つからなかった。
1|語彙|My flight was -------, so I got home very late.|delayed;delivered;decided;described|帰りが遅くなった理由は、飛行機が delayed（遅れた）から。de- で始まる語の見間違いに注意。訳：飛行機が遅れたので、家に着くのがとても遅くなった。
1|語彙|Could you ------- me a hand with these bags?|give;take;put;make|give 人 a hand で「人に手を貸す」。訳：このかばんを運ぶのに、手を貸してくれますか。
# 品詞
1|品詞|The hotel staff were very ------- to us.|helpful;help;helps;helpfully|very の後ろで、be動詞 were につながるのは形容詞 helpful（親切に助けてくれる）。訳：ホテルのスタッフは、私たちにとても親切だった。
1|品詞|The children waited ------- for the bus.|patiently;patient;patience;patients|動詞 waited を説明するのは副詞 patiently（がまん強く）。patient は形容詞、patience は名詞。訳：子どもたちは、辛抱強くバスを待った。
1|品詞|The ------- of the new bridge will take two years.|construction;construct;constructive;constructed|The と of の間は名詞。construction（建設）。訳：新しい橋の建設には2年かかる。
1|品詞|The seats on this train are very -------.|comfortable;comfort;comfortably;comforts|are very の後ろは形容詞 comfortable（快適な）。訳：この電車の座席は、とても快適だ。
1|品詞|We had a ------- meeting before lunch.|short;shortly;shorten;shortness|a と名詞 meeting の間は形容詞 short（短い）。shortly は「まもなく」という副詞。訳：昼食の前に、短い会議をした。
1|品詞|Please check the ------- of the package before you send it.|weight;weigh;weighs;weighed|the と of の間は名詞 weight（重さ）。weigh は「重さを量る」という動詞。訳：荷物を送る前に、重さを確かめてください。
1|品詞|The shop is ------- closed on national holidays.|usually;usual;unusual;usualness|is と closed の間に入って「ふだんは閉まっている」と説明するのは副詞 usually。訳：その店は、祝日はたいてい閉まっている。
1|品詞|My aunt is a famous -------.|writer;write;writing;written|famous の後ろは名詞で、「おば」は人なので writer（作家）。writing は「文章・書くこと」。訳：私のおばは有名な作家だ。
1|品詞|We need your ------- before we can start the work.|approval;approve;approved;approves|your の後ろは名詞 approval（承認）。-al で終わる名詞に注意。訳：仕事を始める前に、あなたの承認が必要です。
1|品詞|The new staff members are young and -------.|energetic;energy;energetically;energize|and は同じ種類の語をつなぐ。young（形容詞）and energetic（形容詞・元気な）。訳：新しいスタッフは、若くて元気だ。
# 動詞の形
1|be動詞|The documents on the table ------- for the meeting.|are;is;be;was|主語は the table ではなく、複数の The documents。だから are。訳：テーブルの上の書類は、会議で使うものだ。
1|時制|We ------- to this building two months ago.|moved;move;have moved;will move|two months ago（2か月前）があるので過去形。ago と have moved は一緒に使えない。訳：私たちは2か月前に、この建物に移ってきた。
1|不定詞・動名詞|Please remember ------- the door before you go home.|to lock;locking;lock;locked|remember to 〜 は「忘れずに〜する」。remember 〜ing は「〜したことを覚えている」。訳：帰る前に、忘れずにドアに鍵をかけてください。
1|受動態|Breakfast ------- from six to ten every morning.|is served;serves;is serving;serving|朝食は「出される」側なので、受動態 is served。訳：朝食は毎朝6時から10時まで出されます。
1|完了形|Have you ever ------- to Canada?|been;go;went;be|Have you ever の後ろは過去分詞。have been to 〜 で「〜に行ったことがある」。訳：カナダに行ったことがありますか。
1|助動詞|It will be cold tonight, so you ------- take a coat.|should;have;are;want|後ろが動詞の原形 take なので、助動詞 should（〜したほうがいい）。have と want には to が必要。訳：今夜は寒くなるので、コートを持っていったほうがいい。
1|分詞|The woman ------- the blue hat is our new neighbor.|wearing;wears;worn;wear|文の動詞は is。前の The woman を「〜をかぶっている」と説明するのは wearing。訳：青い帽子をかぶっている女性は、新しいお隣さんだ。
1|一致|One of my coworkers ------- in Osaka.|lives;live;living;are living|主語は coworkers ではなく One（1人）。だから lives。訳：同僚の1人は大阪に住んでいる。
# 代名詞
1|代名詞|Ms. Hill always brings ------- own cup to the office.|her;she;hers;herself|own（自分の）の前は所有格 her。訳：ヒルさんは、いつも自分のカップを会社に持ってくる。
1|代名詞|The museum is closed today, so let's go on ------- day.|another;other;others;ones|数えられる名詞の単数 day の前は another（別の）。other の後ろは、ふつう複数形。訳：美術館は今日は休みなので、別の日に行こう。
1|代名詞|Mr. Sato invited ------- to his birthday party.|us;we;our;ours|動詞 invited の後ろ（〜を）は目的格 us。訳：佐藤さんは、私たちを誕生日パーティーに招待してくれた。
1|代名詞|These are your tickets, and these are -------.|mine;my;me;I|後ろに名詞がないので「私のもの」を表す mine。my なら my tickets と名詞が必要。訳：こちらがあなたのチケットで、こちらが私のです。
# 前置詞と接続詞
1|前置詞|Our summer sale starts ------- July.|in;on;at;of|月の前は in。日付や曜日なら on、時刻なら at。訳：夏のセールは7月に始まります。
1|前置詞|There is a large clock ------- the wall of the lobby.|on;to;of;with|壁の面にくっついているので on the wall。訳：ロビーの壁に、大きな時計がかかっている。
1|前置詞|We walked ------- the park to get to the station.|through;between;until;since|through は「〜の中を通り抜けて」。between は2つのものの間。訳：駅に行くのに、公園の中を通って歩いた。
1|前置詞|The bank is just ------- from the post office.|across;between;next;near|across from 〜 で「〜の向かいに」。next なら next to、near なら from なしで使う。訳：銀行は、郵便局のちょうど向かいにある。
1|前置詞|I will meet you ------- the entrance of the building.|at;of;from;until|待ち合わせの地点は at。訳：建物の入り口で会いましょう。
1|前置詞・接続詞|Ms. Kato went home early ------- she had a headache.|because;because of;but;during|後ろに she had（主語＋動詞）が続くので、接続詞 because。because of の後ろは名詞。訳：加藤さんは頭が痛かったので、早く帰った。
1|前置詞・接続詞|Please turn off your phone ------- the movie starts.|before;during;than;by|後ろに the movie starts（主語＋動詞）が続くので、接続詞 before。during と by の後ろは名詞。訳：映画が始まる前に、携帯電話の電源を切ってください。
# 関係詞
1|関係詞|We need someone ------- can speak Chinese.|who;which;whose;when|前が人（someone）で、後ろに主語がない → who。訳：中国語を話せる人が必要だ。
1|関係詞|This is the restaurant ------- we had dinner last night.|where;which;who;what|前が場所で、後ろの we had dinner last night は欠けた所のない文 → where。訳：ここが、昨夜私たちが夕食をとったレストランだ。
1|関係詞|The movie ------- we saw last night was very long.|that;who;where;when|前が物で、後ろの saw に「何を」が欠けている → that（which でもよい）。訳：昨夜見た映画は、とても長かった。
1|関係詞|Do you remember the day ------- we first met?|when;which;who;what|前が時（the day）で、後ろは欠けた所のない文 → when。訳：私たちが初めて会った日を覚えていますか。
1|関係詞|The company ------- makes these chairs is in Sweden.|that;where;whose;when|後ろの makes に主語が欠けている → that（which でもよい）。where の後ろには、主語のある文が来る。訳：このいすを作っている会社は、スウェーデンにある。
# 比較
1|比較|It is ------- today than it was yesterday.|colder;cold;coldest;more cold|than があるので比較級。cold は短い語なので、more をつけずに colder。訳：今日は昨日より寒い。
1|比較|This is the ------- book I have ever read.|most interesting;more interesting;interesting;interestingly|the 〜 I have ever read（今まで読んだ中でいちばん〜）は最上級。長い語なので most をつける。訳：これは、今まで読んだ中でいちばんおもしろい本だ。
1|比較|Taking the train is ------- expensive than taking a taxi.|less;least;little;few|than があるので比較級。less expensive で「（〜より）高くない」。訳：電車に乗るほうが、タクシーに乗るより安い。
1|比較|My new office is as ------- as the old one.|bright;brighter;brightest;more bright|as と as の間は、形を変えないもとの形。訳：新しい事務所は、前の事務所と同じくらい明るい。
1|比較|Ms. Ono speaks French ------- than I do.|better;good;well;best|than があるので比較級。well（上手に）の比較級は better。訳：小野さんは、私よりフランス語を話すのが上手だ。
1|比較|This store has ------- customers on weekends than on weekdays.|more;many;most;much|than があるので、many の比較級 more。訳：この店は、平日より週末のほうが客が多い。
`,
P2: `
# レベル1
1|When does the bus leave?|In about ten minutes.|From the stop across the street.|Yes, I left it there.|バスはいつ出ますか。→ あと10分くらいです。When には時で答える。leave と left は音のひっかけ。
1|Where did you have lunch today?|At the noodle shop next door.|Around twelve thirty.|With my coworkers.|今日はどこで昼食をとりましたか。→ 隣のめん類の店です。Where には場所。時刻（When）や相手（Who）の答えは不可。
1|Who's that man by the door?|That's our new director.|It's the door on the left side.|No, it isn't locked.|ドアのそばの男性は誰ですか。→ 新しい部長です。Who には人で答える。
1|What did you do last weekend?|I visited my parents.|It lasted for about two hours.|Next Saturday morning.|先週末は何をしましたか。→ 両親をたずねました。last と lasted は音のひっかけ。
1|How many people are coming to the party?|About thirty, I think.|On Friday evening.|It was a lot of fun.|パーティーには何人来ますか。→ 30人くらいだと思います。How many には数で答える。
1|Do you have a pen?|Here, use mine.|Yes, he did.|It's open until six.|ペンはありますか。→ どうぞ、私のを使って。Yes がなくても、渡していれば答えになる。pen と open は音のひっかけ。
1|Is there a bank near here?|Yes, just around the corner.|I opened a bank account last week.|No, I didn't hear it.|この近くに銀行はありますか。→ はい、角を曲がってすぐです。here と hear は同じ音。
1|Can I borrow your umbrella?|Sorry, I need it today.|She borrowed two books.|Yes, it was sunny.|傘を借りてもいいですか。→ すみません、今日は自分で使うんです。断るときは Sorry のあとに理由を言う。
1|What's the weather like in Boston?|It's cold and windy.|I'd like to go there someday.|For three days.|ボストンの天気はどうですか。→ 寒くて風が強いです。What 〜 like? は「どんなようす？」。
1|Which train should we take?|The next one is faster.|Yes, we should.|It took almost an hour.|どの電車に乗ればいいですか。→ 次の電車のほうが速いです。Which に Yes では答えない。
1|Why was Mr. Ito late this morning?|He missed his train.|Until late at night.|At nine fifteen.|伊藤さんは今朝なぜ遅れたのですか。→ 電車に乗り遅れたんです。Because がなくても、理由なら正解。
1|Have you met our new receptionist?|Yes, we had lunch together.|I'd like a receipt, please.|The meeting is at ten.|新しい受付の人にはもう会いましたか。→ はい、一緒に昼食をとりました。receptionist と receipt、met と meeting は音のひっかけ。
1|Shall I turn on the air conditioner?|Yes, it's hot in here.|It's your turn next.|The bike is in good condition.|エアコンをつけましょうか。→ はい、ここは暑いので。Shall I 〜? は「〜しましょうか」という申し出。
1|How long have you worked here?|For almost five years.|It's a long way to walk.|By subway, usually.|ここで働いてどのくらいになりますか。→ 5年近くです。How long には期間。work と walk は音のひっかけ。
1|Would you like a receipt?|No, that's all right.|He received an award last week.|It's a recipe for chicken soup.|レシートはご入り用ですか。→ いえ、結構です。receipt・received・recipe は音のひっかけ。
1|Whose phone is ringing?|Oh, it's mine.|She's wearing a gold ring.|I'll call you back later.|誰の電話が鳴っていますか。→ あ、私のです。Whose には持ち主で答える。
1|What's in this box?|Some old magazines.|At the post office.|It's not very heavy.|この箱には何が入っていますか。→ 古い雑誌です。What には物で答える。
1|Did you enjoy the concert?|Yes, the band was great.|At the city hall.|Tickets are ten dollars.|コンサートは楽しかったですか。→ はい、バンドがすばらしかったです。場所や値段は聞かれていない。
1|Are you free tomorrow afternoon?|No, I have a dentist appointment.|It's free of charge.|It was sunny.|明日の午後は空いていますか。→ いえ、歯医者の予約があります。free には「ひまな」と「無料の」の意味がある。
1|How far is your office from here?|It's a ten-minute walk.|From nine to five every weekday.|She's a police officer.|あなたの会社はここからどのくらいですか。→ 歩いて10分です。How far には、距離のほか、かかる時間でも答えられる。
1|What do you want for dinner?|Let's order a pizza.|At seven o'clock.|It was delicious.|夕食は何がいいですか。→ ピザを頼みましょう。What には物。時刻は When の答え。
1|Is Ms. Reed in her office?|No, she's out for lunch.|I've already read it twice.|It's a tall office building.|リードさんは部屋にいますか。→ いえ、昼食に出ています。いるかどうかに答えているのはこれだけ。office のくり返しや、綴りの似た Reed と read につられない。
1|Let's take a taxi.|Good idea. It's raining.|The tax is ten percent.|It took a long time.|タクシーに乗りましょう。→ いいですね。雨が降っていますし。Let's 〜 は誘い。taxi と tax は音のひっかけ。
1|When did you move to this city?|Three years ago.|It was a very good movie.|To the second floor.|この町にはいつ引っ越してきましたか。→ 3年前です。move と movie は音のひっかけ。
1|How often do you cook at home?|Almost every day.|About half an hour.|In the kitchen.|家ではどのくらいの頻度で料理をしますか。→ ほとんど毎日です。How often には回数。かかる時間は How long の答え。
1|Do you want to sit inside or outside?|Outside would be nice.|Yes, I do.|It's on the left side.|中の席と外の席、どちらがいいですか。→ 外がいいですね。A or B の質問に Yes では答えない。
1|The elevator isn't working.|Let's use the stairs.|He works on Sundays.|On the fifth floor.|エレベーターが動いていません。→ 階段を使いましょう。質問でない文には、「ではどうするか」を答える。
1|You speak Spanish, don't you?|Yes, I lived in Mexico.|It was a wonderful speech.|She's from Spain.|スペイン語を話せますよね。→ はい、メキシコに住んでいたので。speak と speech は音のひっかけ。
1|What's wrong with this computer?|It won't turn on.|That's the right way to do it.|It was on sale.|このパソコンはどこが悪いのですか。→ 電源が入らないんです。What's wrong with 〜? は「〜はどうしたの？」。
1|Could you turn down the music?|Oh, sorry about that.|Turn left at the traffic light.|He's a famous musician.|音楽の音を小さくしてもらえますか。→ あ、すみません。turn down は「音を小さくする」。
# レベル2（遠回しな答えが多い）
2|Who's going to order the office supplies?|I already did.|In alphabetical order.|It was a big surprise.|事務用品は誰が注文しますか。→ もう私がしました。「これからする人」ではなく、「もう済んだ」と答える型。
2|When will the report be ready?|I'm almost done with it.|The reporter from the local paper.|Yes, I've read it already.|報告書はいつできますか。→ もう少しで終わります。時刻を言わなくても答えになる。
2|Where's the nearest pharmacy?|I'm not from around here.|He works on a farm.|Twice a day, after meals.|いちばん近い薬局はどこですか。→ このあたりの者ではないんです。「知らない」と遠回しに言う型。
2|Would you rather drive or take the train?|The train is less stressful.|Yes, I'd rather.|The trainers are on the second floor.|車で行くのと電車に乗るのと、どちらがいいですか。→ 電車のほうが疲れません。train と trainers は音のひっかけ。
2|Don't you need a password to log in?|Yes, it's on this card.|I walked past it this morning.|It's a very long word.|ログインにはパスワードが必要ではないですか。→ はい、このカードに書いてあります。否定の質問でも、必要なら Yes。
2|I heard the cafeteria is closing early today.|Then let's eat now.|A cup of tea, please.|It's close to the main exit.|今日は食堂が早く閉まるそうですよ。→ では、いま食べましょう。質問でない文には、「ではどうするか」を答える。
2|How do I change my address in the system?|Human Resources can do that for you.|I really like your new dress.|Here's your change.|システムの住所はどうやって変えるのですか。→ 人事部がやってくれますよ。やり方の代わりに、頼む相手を教えている。
2|Has anyone called the electrician?|He's coming at two.|Yes, it's an electric car.|They call him Bob.|誰か電気屋さんに電話しましたか。→ 2時に来ます。「もう呼んである」ということ。
2|Why is the parking lot so full today?|There's an event next door.|No, thank you. I'm full.|About two hundred cars.|今日はなぜ駐車場がこんなにいっぱいなのですか。→ 隣で催し物があるんです。full には「満腹」の意味もある。
2|Can you come in early on Monday?|What time do you need me?|I came here by bus.|It was a busy Monday.|月曜日は早く来てもらえますか。→ 何時に来ればいいですか。質問で返すのも、よくある答え方。
2|You ordered the business cards, didn't you?|They should arrive tomorrow.|He's away on business this week.|Here's my credit card.|名刺は注文しましたよね。→ 明日届くはずです。「注文した」と言わずに、結果を伝えている。
2|What's the best way to contact Mr. Wells?|He always checks his e-mail.|It's a two-year contract.|Take the second street on the right.|ウェルズさんに連絡するには、どうするのがいちばんいいですか。→ メールならいつも見ていますよ。contact と contract は音のひっかけ。
2|Is the museum free for students?|Only on Wednesdays.|I'm free after three o'clock.|They're studying history.|その美術館は学生は無料ですか。→ 水曜日だけです。Yes/No の代わりに、条件を答える型。
2|It's so cold in this office.|I'll turn up the heat.|She hasn't told me yet.|The office opens at nine.|この事務所はとても寒いですね。→ 暖房を強くします。cold と told は音のひっかけ。office のくり返しにもつられない。
2|Did the client like our proposal?|She asked for a few changes.|Yes, they look alike.|I'd like to go, too.|お客さんは提案を気に入ってくれましたか。→ 少し変えてほしいと言われました。Yes/No を言わずに、ようすを伝えている。
`,
P34: [
  // ---- レベル1 ----
  { id: 'y0', lv: 1, kind: 'conv', title: 'シャツの交換', lines: [
    ['W', "Hi. I bought this shirt here yesterday, but it's too small."],
    ['M', "I'm sorry about that. Would you like a larger one?"],
    ['W', 'Yes, please. Do you have it in medium?'],
    ['M', "Let me check. We have a medium in white, but we don't have one in blue."],
    ['W', "That's fine. I'll take it. White goes with everything."]],
    ja: '女：こんにちは。昨日ここでこのシャツを買ったのですが、小さすぎました。／男：申し訳ありません。もっと大きいのにしますか。／女：ええ、お願いします。Mサイズはありますか。／男：確認します。白のMはありますが、青のMはありません。／女：それで大丈夫です。それにします。白は何にでも合いますから。',
    qs: [['What is the problem with the shirt?', 'It is too small.', 'It is dirty.', 'It is the wrong color.', 'It has a hole in it.'],
      ['What does the woman want?', 'A different size', 'Her money back', 'A gift box', 'A new receipt'],
      ['What color shirt will the woman get?', 'White', 'Blue', 'Green', 'Black']],
    ex: "1. it's too small（小さすぎる）と最初に言っている。\n2. larger one（もっと大きいの）をすすめられて、Yes, please.\n3. 青はないが、White goes with everything. と言って白に決めた。両方の色が聞こえるので、最後まで聞く。" },
  { id: 'y1', lv: 1, kind: 'conv', title: 'チェックインの前に', lines: [
    ['M', 'Good morning. My name is Paul Evans. I have a room reserved for tonight.'],
    ['W', "Good morning, Mr. Evans. I'm sorry, but check-in starts at three."],
    ['M', 'I see. Can I leave my bags here until then?'],
    ['W', "Of course. We'll keep them behind the front desk."],
    ['M', 'Thanks. Is there a good place for breakfast near here?'],
    ['W', "Yes, there's a nice cafe across the street."]],
    ja: '男：おはようございます。ポール・エバンスといいます。今夜の部屋を予約しています。／女：おはようございます、エバンス様。申し訳ありませんが、チェックインは3時からです。／男：そうですか。それまで、かばんをここに置いておけますか。／女：もちろんです。フロントの奥でお預かりします。／男：ありがとう。この近くに、朝食にいい店はありますか。／女：はい、通りの向かいにすてきなカフェがあります。',
    qs: [['Where most likely are the speakers?', 'At a hotel', 'At a cafe', 'At an airport', 'At a train station'],
      ['What will the woman keep for the man?', 'His bags', 'His passport', 'His car keys', 'His ticket'],
      ['What will the man probably do next?', 'Have breakfast', 'Go up to his room', 'Pay for his room', 'Take a taxi']],
    ex: '1. room reserved（部屋の予約）と check-in（チェックイン）から、ホテル。\n2. Can I leave my bags here…? に、Of course. と答えている。\n3. 朝食の店をたずねている。チェックインは3時からなので、部屋にはまだ入れない。' },
  { id: 'y2', lv: 1, kind: 'talk', title: '美術館の案内', lines: [
    ['N', "Welcome to the Brookside Art Museum. My name is Nina, and I'll show you around today."],
    ['N', "The tour takes about one hour. First, we'll look at the paintings on the first floor. After that, we'll go out to the garden."],
    ['N', "You can take pictures in the garden, but please don't use your cameras inside the building."],
    ['N', 'If you have any questions, please ask me at any time.']],
    ja: 'ブルックサイド美術館へようこそ。私はニーナです。今日は私がご案内します。所要時間は約1時間です。まず、1階で絵を見ます。そのあと、庭に出ます。庭では写真を撮ってかまいませんが、建物の中ではカメラを使わないでください。質問があれば、いつでも聞いてください。',
    qs: [['Who most likely is the speaker?', 'A tour guide', 'A painter', 'A gardener', 'A camera shop clerk'],
      ['What will the listeners see first?', 'Some paintings', 'Some photographs', 'A garden', 'A short movie'],
      ['Where can the listeners take pictures?', 'In the garden', 'In the gift shop', 'On the first floor', 'In every room']],
    ex: "1. I'll show you around.（ご案内します）→ 案内係。\n2. First, 〜. After that, 〜. の順番を聞き取る。\n3. 庭ではよいが、建物の中はだめ。but の前と後ろで逆のことを言っている。" },
  { id: 'y3', lv: 1, kind: 'talk', title: 'ラジオの天気予報', lines: [
    ['N', 'Good morning. This is Kevin Shaw with your morning weather report.'],
    ['N', "It's sunny now, but it will start to rain around noon, so please take an umbrella with you."],
    ['N', 'The rain will stop tonight, and tomorrow will be warm and sunny all day.'],
    ['N', 'Next, Emily Park will tell you about the traffic. Please stay with us.']],
    ja: 'おはようございます。ケビン・ショーが朝の天気予報をお伝えします。今は晴れていますが、正午ごろから雨が降り始めるので、傘をお持ちください。雨は今夜やみ、明日は一日中、暖かく晴れるでしょう。次は、エミリー・パークが交通情報をお伝えします。このままお聞きください。',
    qs: [['When will it start to rain?', 'Around noon', 'Early in the morning', 'Tonight', 'Tomorrow'],
      ['What are the listeners told to take?', 'An umbrella', 'A warm coat', 'Some water', 'A city map'],
      ['What will the listeners hear next?', 'Traffic news', 'A weather report', 'Some music', 'A sports program']],
    ex: '1. it will start to rain around noon。Tonight は雨がやむとき。\n2. please take an umbrella with you。\n3. Next, … the traffic と予告している。放送では、Next の後ろがよく問われる。' },
  { id: 'y4', lv: 1, kind: 'conv', title: '電車の忘れ物', lines: [
    ['W', 'Excuse me. I think I left my umbrella on the train this morning.'],
    ['M', 'What does it look like?'],
    ['W', "It's long and red, and it has a wooden handle."],
    ['M', 'Let me see. Yes, someone found it an hour ago. Please write your name and phone number on this card.'],
    ['W', 'Sure. Thank you so much!']],
    ja: '女：すみません。今朝、電車に傘を忘れたと思うのですが。／男：どんな傘ですか。／女：長くて赤い傘で、持ち手が木です。／男：見てみます。はい、1時間前に見つけた人がいます。このカードに、お名前と電話番号を書いてください。／女：わかりました。本当にありがとうございます！',
    qs: [['What did the woman lose?', 'An umbrella', 'A phone', 'A train ticket', 'A red bag'],
      ['Who most likely is the man?', 'A station worker', 'A taxi driver', 'A shop clerk', 'A train passenger'],
      ['What does the man ask the woman to do?', 'Fill out a card', 'Come back in an hour', 'Call another station', 'Buy a new ticket']],
    ex: '1. I left my umbrella on the train。red は傘の色で、かばんではない。\n2. 電車の忘れ物を預かっている人 → 駅員。\n3. write your name and phone number on this card を、fill out a card（カードに記入する）と言い換えている。' },
  { id: 'y5', lv: 1, kind: 'talk', title: '車内放送', lines: [
    ['N', "Good afternoon, everyone. This is the two o'clock train to Riverton. We will stop at Hillside, Lake Park, and Riverton."],
    ['N', 'Drinks and sandwiches are sold in Car 4. The restaurant car is closed today.'],
    ['N', 'If you need help, please talk to a member of our staff. They are wearing green jackets.'],
    ['N', 'Our next stop is Hillside. The doors on the left side will open.']],
    ja: 'みなさま、こんにちは。この電車は、2時発のリバートン行きです。ヒルサイド、レイクパーク、リバートンに止まります。お飲み物とサンドイッチは、4号車で販売しています。食堂車は、本日は営業していません。お困りのときは、乗務員に声をおかけください。緑の上着を着ています。次は、ヒルサイドです。左側のドアが開きます。',
    qs: [['Where is the announcement being made?', 'On a train', 'On an airplane', 'At a bus stop', 'In a restaurant'],
      ['What can the listeners do in Car 4?', 'Buy some food', 'Buy a ticket', 'Get a green jacket', 'Use the restroom'],
      ['What is the next stop?', 'Hillside', 'Lake Park', 'Riverton', 'Green Lake']],
    ex: '1. This is the two o\'clock train to Riverton.\n2. Drinks and sandwiches are sold → Buy some food と言い換えている。\n3. 駅の名前は3つ出てくる。Our next stop is の後ろだけ聞き取ればよい。' },
  // ---- レベル2 ----
  { id: 'y6', lv: 2, kind: 'conv', title: '弁当の数の変更', lines: [
    ['W', 'Good morning, Corner Kitchen. This is Julia speaking.'],
    ['M', 'Hi, this is Mark Owens from Tandem Travel. I ordered thirty lunch boxes for our seminar on Thursday, but ten more people have signed up.'],
    ['W', "So you need forty now. That's no problem. Would you like to add any drinks?"],
    ['M', 'No, thanks. But could you bring everything at eleven thirty instead of noon?'],
    ['W', "Sure. I'll e-mail you a new bill this afternoon."]],
    ja: '女：おはようございます、コーナー・キッチンのジュリアです。／男：タンデム・トラベルのマーク・オーウェンズです。木曜日のセミナー用にお弁当を30個注文したのですが、申し込みが10人増えまして。／女：では、40個ですね。問題ありません。お飲み物も追加しますか。／男：いえ、結構です。ただ、正午ではなく、11時半に全部届けてもらえますか。／女：わかりました。今日の午後に、新しい請求書をメールでお送りします。',
    qs: [['Why is the man calling?', 'To change an order', 'To cancel a seminar', 'To ask about a menu', 'To complain about a delivery'],
      ['How many lunch boxes does the man need?', 'Forty', 'Thirty', 'Ten', 'Eleven'],
      ['What will the woman do this afternoon?', 'Send a new bill', 'Deliver some lunches', 'Attend a seminar', 'Buy some drinks']],
    ex: '1. 30個注文したあとに人が増えた → 注文の変更。\n2. 30、10、40 と数字が3つ出てくる。最後に決まった数を選ぶ。\n3. I\'ll e-mail you a new bill。弁当を届けるのは木曜日。' },
  { id: 'y7', lv: 2, kind: 'conv', title: '同僚の送別会（3人）', lines: [
    ['W', "Victor's last day is next Friday. We should have a party for him."],
    ['M', 'Good idea. How about the Italian place on Grove Street? He loves their pasta.'],
    ['W2', "I called them this morning. They're closed for repairs until next month."],
    ['W', "Then let's have it here in the break room. I can order some food."],
    ['M', "Great. I'll get a card, and we can all sign it."]],
    ja: '女1：ビクターは来週の金曜日が最後の出勤日よ。送別会を開かないと。／男：いいね。グローブ通りのイタリア料理店はどう？彼はあそこのパスタが大好きだよ。／女2：今朝、電話してみたの。店の修理で、来月まで閉まっているって。／女1：じゃあ、ここの休憩室で開きましょう。食べ物は私が注文するわ。／男：いいね。僕がカードを買ってくるから、みんなでサインしよう。',
    qs: [['What are the speakers planning?', 'A party for a coworker', 'A trip to Italy', 'A lunch with a client', 'A cooking class'],
      ['What is the problem with the restaurant?', 'It is closed now.', 'It is too expensive.', 'It is too far away.', 'It is fully booked.'],
      ['What does the man offer to do?', 'Get a card to sign', 'Order some food', 'Call a restaurant', 'Clean the break room']],
    ex: "1. last day（最後の出勤日）と party から、同僚の送別会。\n2. closed for repairs（修理のため休業中）。\n3. 食べ物を注文するのは女性。「誰が何をするか」を分けて聞く。" },
  { id: 'y8', lv: 2, kind: 'conv', title: '出張の行き方', lines: [
    ['M', 'Erin, have you bought our train tickets to Denver yet?'],
    ['W', "Not yet. The morning trains are all sold out, so we'd have to leave at one."],
    ['M', "But our meeting with the client starts at two. We'd never make it."],
    ['W', "Why don't we drive? It takes about three hours, and we can use a company car."],
    ['M', "That works. I'll reserve one now. Could you tell the hotel that we'll need a parking space?"]],
    ja: '男：エリン、デンバー行きの電車の切符はもう買った？／女：まだよ。朝の電車は全部売り切れで、1時に出るしかないの。／男：でも、お客さんとの会議は2時からだよ。とても間に合わない。／女：車で行くのはどう？3時間くらいで着くし、社用車が使えるわ。／男：それならいける。今すぐ予約するよ。駐車場が必要だと、ホテルに伝えてくれる？',
    qs: [['What problem does the woman mention?', 'Some trains are sold out.', 'A meeting was canceled.', 'A hotel has no rooms.', 'A company car broke down.'],
      ['How will the speakers probably travel?', 'By car', 'By train', 'By plane', 'By bus'],
      ['What does the man ask the woman to do?', 'Contact a hotel', 'Reserve a company car', 'Call the client', 'Buy train tickets']],
    ex: "1. The morning trains are all sold out。\n2. Why don't we drive?（車で行かない？）に、That works.（それならいける）と答えている。\n3. Could you tell the hotel…? がお願い。社用車を予約するのは男性自身。" },
  { id: 'y9', lv: 2, kind: 'talk', title: '修理店の自動音声', lines: [
    ['N', 'Thank you for calling Bright Home Electronics. Our office is closed now. We are open from 9 A.M. to 6 P.M., Monday through Saturday.'],
    ['N', 'If you are calling about an order, please have your order number ready and press one.'],
    ['N', 'To ask for a repair, please visit our website. You can choose a date and time there.'],
    ['N', "To leave a message, please stay on the line. We'll call you back on the next business day."]],
    ja: 'ブライト・ホーム電器にお電話いただき、ありがとうございます。ただいま営業時間外です。営業時間は、月曜日から土曜日の午前9時から午後6時までです。ご注文についてのお電話は、注文番号をご用意のうえ、1番を押してください。修理のお申し込みは、ウェブサイトをご覧ください。日時をお選びいただけます。伝言を残す場合は、このままお待ちください。翌営業日に、こちらからお電話します。',
    qs: [['On which day is the office closed?', 'Sunday', 'Monday', 'Friday', 'Saturday'],
      ['What should people calling about an order have ready?', 'An order number', 'A credit card', 'A home address', 'A product name'],
      ['How can the listeners ask for a repair?', 'By using a website', 'By pressing one', 'By going to a store', 'By leaving a message']],
    ex: '1. Monday through Saturday（月〜土）に開いている → 休みは日曜日。\n2. have your order number ready。\n3. 注文は1番、修理はウェブサイト、伝言はそのまま待つ。用件と方法を組にして聞く。' },
  { id: 'y10', lv: 2, kind: 'talk', title: '駐車場の工事', lines: [
    ['N', 'Good morning, everyone. I have some news about our parking lot. Next Monday, workers will start painting new lines, so the lot will be closed for three days.'],
    ['N', 'During that time, please park at the shopping center across the street. The company will pay for it, so bring your parking ticket to the front desk.'],
    ['N', 'If you ride a bicycle to work, nothing will change. You can use the bicycle area as usual.'],
    ['N', "Thank you for your help. Now, let's start today's meeting."]],
    ja: 'みなさん、おはようございます。駐車場についてお知らせがあります。次の月曜日から、新しい線を引く作業が始まるので、駐車場は3日間使えません。その間は、通りの向かいのショッピングセンターにとめてください。料金は会社が払うので、駐車券をフロントに持ってきてください。自転車で通勤している人は、何も変わりません。いつもどおり、駐輪場を使えます。ご協力よろしくお願いします。では、今日の会議を始めましょう。',
    qs: [['Why will the parking lot be closed?', 'It will be painted.', 'It will be cleaned.', 'It will be made larger.', 'It will be used for an event.'],
      ['What should employees bring to the front desk?', 'A parking ticket', 'A car key', 'A shopping bag', 'An ID card'],
      ['What does the speaker say about the bicycle area?', 'It will stay open.', 'It will be moved.', 'It will cost money.', 'It is across the street.']],
    ex: '1. painting new lines（新しい線を引く）→ be painted と言い換えている。\n2. bring your parking ticket to the front desk。料金は会社が払ってくれる。\n3. nothing will change（何も変わらない）→ いつもどおり使える。' },
],
P7: [
  // ---- レベル1 ----
  { id: 'y0', lv: 1, docs: [{ kind: 'notice', title: 'Lost and Found', body: 'We found a black wallet in the cafeteria on Tuesday afternoon. There is no name in it, but there is a photo of a dog.\nIf this is your wallet, please come to the security office on the first floor. The office is open from 8 A.M. to 6 P.M. on weekdays.\nWe will keep the wallet until the end of the month. After that, we will take it to the police station.' }],
    ja: '【落とし物】火曜日の午後、食堂で黒い財布を見つけました。中に名前はありませんが、犬の写真が入っています。あなたの財布なら、1階の警備室まで来てください。警備室は、平日の午前8時から午後6時まで開いています。財布は月末まで預かります。そのあとは、警察署に届けます。',
    qs: [['Where was the wallet found?', 'In the cafeteria', 'In the security office', 'In the parking lot', 'At the police station'],
      ['What does the notice say is in the wallet?', 'A picture of a dog', "The owner's name", 'A key to an office', 'A train ticket'],
      ['What will happen to the wallet after the end of the month?', 'It will go to the police.', 'It will be thrown away.', 'It will be sent to the owner.', 'It will be put in the cafeteria.']],
    ex: '1. We found a black wallet in the cafeteria。警備室は、受け取りに行く場所。\n2. photo → picture の言い換え。名前は入っていない（There is no name in it）。\n3. After that の後ろに書いてある。' },
  { id: 'y1', lv: 1, docs: [{ kind: 'email', head: ['To: Design Team', 'From: Jane Foster', 'Subject: Lunch on Thursday'], body: 'Hi everyone,\nOur new designer, Leo Grant, will join our team on Thursday. Let\'s have lunch together that day and welcome him.\nWe will meet at Cafe Luna on King Street at 12:15. The company will pay for the food, so you do not need to bring any money.\nIf you cannot come, please tell me by Tuesday. Also, let me know if there is anything you cannot eat.\nSee you there,\nJane' }],
    ja: 'みなさんへ。新しいデザイナーのレオ・グラントさんが、木曜日からチームに加わります。その日にみんなで昼食をとって、歓迎しましょう。12時15分に、キング通りのカフェ・ルナに集まります。食事代は会社が払うので、お金はいりません。来られない人は、火曜日までに私に教えてください。食べられないものがある人も、知らせてください。では、当日。ジェーン',
    qs: [['Why did Ms. Foster write the e-mail?', 'To invite people to lunch', 'To ask for some money', 'To describe a new cafe', 'To say goodbye to a coworker'],
      ['Who is Leo Grant?', 'A new team member', 'A cafe owner', 'A cook', 'A customer'],
      ['What should people do if they cannot come?', 'Tell Ms. Foster', 'Call Cafe Luna', 'Write to Mr. Grant', 'Choose another day']],
    ex: "1. Let's have lunch together（一緒に昼食をとりましょう）が用件。\n2. Our new designer … will join our team → A new team member。\n3. If you cannot come, please tell me。me はメールを書いた Foster さん。" },
  { id: 'y2', lv: 1, docs: [{ kind: 'ad', title: 'Pedal Bike Shop — Spring Sale', body: 'Is your bicycle ready for spring? Bring it to Pedal Bike Shop!\nFrom March 1 to March 31, we will check and clean your bicycle for only $15 (usually $25). Most bicycles are ready the next day.\nWe also sell bicycles. All used bicycles are 20 percent off this month.\nWe are next to Green Park. Open every day except Wednesday, 10 A.M. to 7 P.M.' }],
    ja: '【ペダル自転車店・春のセール】あなたの自転車は、春の準備ができていますか？ペダル自転車店にお持ちください！3月1日から31日まで、点検と掃除がたったの15ドルです（ふだんは25ドル）。ほとんどの自転車は、翌日に仕上がります。自転車の販売もしています。今月は、中古の自転車がすべて20パーセント引きです。店はグリーン公園の隣です。水曜日以外、毎日午前10時から午後7時まで営業しています。',
    qs: [['How much does it cost to have a bicycle cleaned in March?', '$15', '$25', '$20', '$10'],
      ['What is on sale this month?', 'Used bicycles', 'New bicycles', 'Bicycle lights', 'Helmets'],
      ['When is the shop closed?', 'On Wednesdays', 'On Mondays', 'On weekends', 'On March 31']],
    ex: '1. for only $15 (usually $25)。25ドルは、ふだんの値段。\n2. All used bicycles are 20 percent off。used は「中古の」。\n3. every day except Wednesday（水曜日以外の毎日）→ 休みは水曜日。' },
  { id: 'y3', lv: 1, docs: [{ kind: 'chat', title: '', lines: [
    ['Amy Cole', '3:05', 'Hi, Ben. Are you still at the supermarket?'],
    ['Ben Ortiz', '3:06', "Yes, I'm waiting to pay. Do you need something?"],
    ['Amy Cole', '3:07', 'Could you get two more bottles of water? Five more people are coming to the meeting.'],
    ['Ben Ortiz', '3:08', 'No problem. What about paper cups?'],
    ['Amy Cole', '3:09', 'We have enough. Thanks!'],
    ['Ben Ortiz', '3:10', "OK. I'll be back at the office in twenty minutes."]] }],
    ja: 'エイミー（3:05）：ベン、まだスーパーにいる？／ベン（3:06）：うん、レジに並んでいるところ。何かいる？／エイミー（3:07）：水をあと2本買ってきてくれる？会議に来る人が5人増えるの。／ベン（3:08）：いいよ。紙コップは？／エイミー（3:09）：足りているわ。ありがとう！／ベン（3:10）：了解。20分で会社に戻るよ。',
    qs: [['Where is Mr. Ortiz?', 'At a supermarket', 'At the office', 'In a meeting', 'At a restaurant'],
      ['What does Ms. Cole ask Mr. Ortiz to buy?', 'Some water', 'Some paper cups', 'Some snacks', 'Some coffee'],
      ['At 3:09, what does Ms. Cole mean when she writes, "We have enough"?', 'They do not need more cups.', 'They have plenty of time.', 'No more people will come.', 'The water has arrived.']],
    ex: "1. Are you still at the supermarket? に、Yes と答えている。\n2. two more bottles of water（水をあと2本）。\n3. すぐ前の What about paper cups? への答え → コップは足りている。チャットの意図問題は、直前の発言を読む。" },
  { id: 'y4', lv: 1, docs: [{ kind: 'notice', title: 'Company Picnic — May 20', body: '10:00 A.M. — Meet at the office and take the bus\n11:00 A.M. — Arrive at Silver Lake Park\n12:00 P.M. — Barbecue lunch\n1:30 P.M. — Games and prizes\n3:30 P.M. — Take the bus back to the office\nIf it rains, we will have lunch in the office cafeteria.\nYour family is welcome, too. Please sign up at the front desk by May 12.' }],
    ja: '【会社のピクニック・5月20日】午前10時：会社に集合し、バスに乗る。午前11時：シルバー湖公園に到着。正午：バーベキューの昼食。午後1時30分：ゲームと賞品。午後3時30分：バスで会社に戻る。雨の場合は、会社の食堂で昼食をとります。ご家族もどうぞ。5月12日までに、受付で申し込んでください。',
    qs: [['How will people get to the park?', 'By bus', 'By train', 'By bicycle', 'On foot'],
      ['What will happen if it rains?', 'Lunch will be held indoors.', 'The picnic will be on May 12.', 'The games will start earlier.', 'The bus will not come back.'],
      ['What should people do by May 12?', 'Sign up', 'Pay for lunch', 'Buy a prize', 'Call the park']],
    ex: '1. take the bus（バスに乗る）。\n2. have lunch in the office cafeteria（会社の食堂で）→ indoors（屋内で）と言い換えている。\n3. sign up … by May 12。5月20日はピクニックの日。' },
  // ---- レベル2 ----
  { id: 'y5', lv: 2, docs: [{ kind: 'email', head: ['To: Naomi Blake', 'From: Daniel Cho, Harborview Hotel', 'Subject: Your reservation'], body: 'Dear Ms. Blake,\nThank you for choosing Harborview Hotel. We have reserved a double room for you for three nights, from June 10 to June 13.\nYou asked for a room with an ocean view. Unfortunately, those rooms are all taken on the first night, but we can move you to one on June 11 at no extra cost. If you would rather stay in the same room for all three nights, please let us know by June 5.\nOur free airport shuttle runs every hour until 9:00 P.M. Since your flight arrives at 9:40 P.M., we suggest taking a taxi. The ride takes about fifteen minutes.\nWe look forward to seeing you.\nDaniel Cho' }],
    ja: 'ブレイク様。ハーバービュー・ホテルをお選びいただき、ありがとうございます。6月10日から13日までの3泊、ダブルルームをお取りしました。海の見える部屋をご希望でしたが、あいにく、最初の夜は満室です。ただ、6月11日には、追加料金なしで海の見える部屋に移っていただけます。3泊とも同じ部屋のほうがよろしければ、6月5日までにお知らせください。空港からの無料シャトルバスは、午後9時まで1時間おきに出ています。お客様の飛行機は午後9時40分に着くので、タクシーをおすすめします。15分ほどで着きます。お会いできるのを楽しみにしております。ダニエル・チョー',
    qs: [['What problem does Mr. Cho mention?', 'Some rooms are not available on June 10.', 'The hotel will be closed on June 10.', 'The price of a room has gone up.', "Ms. Blake's flight has been delayed."],
      ['What should Ms. Blake do if she does not want to change rooms?', 'Contact the hotel', 'Pay an extra charge', 'Cancel her reservation', 'Arrive before June 10'],
      ['Why does Mr. Cho suggest taking a taxi?', 'The shuttle bus will not be running.', 'The shuttle bus is expensive.', 'The hotel is far from the airport.', 'The shuttle bus takes too long.']],
    ex: '1. ocean view の部屋は all taken on the first night。taken（埋まっている）→ not available。\n2. the same room … please let us know → Contact the hotel。\n3. シャトルは夜9時まで、到着は夜9時40分 → もう走っていない。2つの時刻を比べる問題。' },
  { id: 'y6', lv: 2, docs: [{ kind: 'article', title: 'Bike-Share Program Comes to Millbrook', body: 'Millbrook residents will soon have a new way to get around. On May 1, the city will open twenty bike stations in the downtown area.\nRiders can pick up a bicycle at any station and return it to any other. The first thirty minutes are free, and each hour after that costs two dollars.\nThe city hopes the program will reduce traffic downtown, where it has become difficult to park. "Many people drive less than two miles to work," said Mayor Anita Flores. "For them, cycling may even be faster."\nIf the program goes well, the city plans to add fifteen more stations near the university next year.' }],
    ja: '【ミルブルックに自転車シェア】ミルブルックの住民は、まもなく新しい移動手段を使えるようになる。5月1日、市は中心部に20か所の自転車置き場を開く。利用者は、どの置き場でも自転車を借りられ、別の置き場に返してもよい。最初の30分は無料で、そのあとは1時間ごとに2ドルかかる。市は、駐車が難しくなっている中心部の交通量を、この制度で減らしたい考えだ。「多くの人が、職場までの2マイル足らずを車で通っています。そういう人には、自転車のほうが速いかもしれません」と、アニタ・フローレス市長は話す。うまくいけば、来年、大学の近くに15か所を増やす予定だ。',
    qs: [['What is the article mainly about?', 'A new service in the city', 'A bicycle race downtown', 'A plan for a new parking garage', 'A change in bus fares'],
      ['How much will it cost to use a bicycle for twenty minutes?', 'Nothing', 'One dollar', 'Two dollars', 'Fifteen dollars'],
      ['What might the city do next year?', 'Open more bike stations', 'Raise the price', 'Build a university', 'Close some roads to cars']],
    ex: '1. タイトルと第1段落から、自転車シェアという新しいサービスの話。\n2. The first thirty minutes are free → 20分なら無料。\n3. plans to add fifteen more stations。If the program goes well（うまくいけば）が、設問の might に対応している。' },
  { id: 'y7', lv: 2, docs: [{ kind: 'memo', head: ['To: All employees', 'From: Olivia Stone, Office Services', 'Subject: Meeting room reservations'], body: 'Starting on October 1, all meeting rooms must be reserved on the company website. The paper calendars on the doors will be taken down.\nToo often, two teams have come to the same room at the same time. With the new system, you can see which rooms are free and reserve one from your computer or phone.\nIf nobody comes to the room within fifteen minutes of the start time, the reservation will be canceled, and another team may use the room.\nThere is a short video about the system on the website. If you still have questions after watching it, please call me at extension 214.' }],
    ja: '全社員へ。10月1日から、会議室はすべて、会社のウェブサイトで予約してもらいます。ドアにある紙のカレンダーは外します。2つのチームが同じ時間に同じ部屋に来ることが、たびたびありました。新しいシステムでは、空いている部屋を見て、パソコンや電話から予約できます。開始から15分たっても誰も来ない場合、予約は取り消され、ほかのチームがその部屋を使えるようになります。ウェブサイトに、システムを説明する短い動画があります。見てもわからないことがあれば、内線214に電話してください。',
    qs: [['Why is the company changing the system?', 'There were double bookings.', 'There were too few rooms.', 'The calendars were expensive.', 'The website was hard to use.'],
      ['What will happen if a team is twenty minutes late?', 'It will lose its reservation.', 'It will have to pay a fee.', 'It will get a phone call.', 'It will be given a smaller room.'],
      ['What should employees do first to learn about the system?', 'Watch a short video', 'Call Ms. Stone', 'Check a paper calendar', 'Go to a training session']],
    ex: '1. two teams have come to the same room at the same time → double bookings（二重予約）。\n2. 15分以内に来ないと取り消し。20分の遅れなら、予約はなくなる。\n3. まず動画を見て、まだ疑問があれば電話する。after watching it に注目。' },
  { id: 'y8', lv: 2, docs: [{ kind: 'article', title: 'Customer Review: TravelLight Suitcase', body: 'By Marcus Bell\nI bought this suitcase two months ago and have already used it on four business trips. It is light, and the wheels are very quiet, even on rough streets. It is also small enough to take on the plane, so I never have to wait for it at the airport.\nI have had only one problem. The handle became loose after my second trip. I called the company, and they sent me a new handle the next day. It was free, and I was able to change it in five minutes.\nThe suitcase is not cheap, but it is worth the price. I have already told two of my coworkers to buy one.' }],
    ja: '【お客様レビュー：トラベルライト・スーツケース】マーカス・ベル。2か月前にこのスーツケースを買い、もう4回の出張で使いました。軽くて、でこぼこの道でも車輪がとても静かです。飛行機の中に持ち込める大きさなので、空港で荷物を待つこともありません。困ったことは1つだけ。2回目の出張のあと、持ち手がゆるくなりました。会社に電話すると、翌日に新しい持ち手を送ってくれました。無料で、5分で交換できました。安くはありませんが、値段だけの価値はあります。すでに同僚2人に、買うようにすすめました。',
    qs: [['What does Mr. Bell like about the suitcase?', 'It does not make much noise.', 'It is cheaper than others.', 'It can hold a lot of clothes.', 'It comes in many colors.'],
      ['What did the company do about the problem?', 'It sent a new part.', 'It returned some money.', 'It repaired the wheels.', 'It sent a new suitcase.'],
      ['What is suggested about Mr. Bell?', 'He travels on business.', 'He works at an airport.', 'He has two suitcases.', 'He rarely takes a plane.']],
    ex: '1. the wheels are very quiet（車輪が静か）→ does not make much noise。\n2. 送られてきたのは new handle（持ち手）→ a new part（部品）。スーツケースごとではない。\n3. four business trips（出張4回）→ 仕事でよく移動する。suggested は「書いてあることから分かる」という意味。' },
],
};
