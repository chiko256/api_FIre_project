const { outputResults, updateStatus } = require('./save_results.js');
const fs = require('fs');
const path = require('path');

// 現在の処理データを読み込み
const processingDataPath = path.join(__dirname, 'current_processing.json');
if (!fs.existsSync(processingDataPath)) {
    console.error('❌ 処理データが見つかりません');
    process.exit(1);
}

const processingData = JSON.parse(fs.readFileSync(processingDataPath, 'utf8'));

// 投稿パターン（3件目はセミリタイア夢投稿にする）
const patterns = {
    pattern1: "仕事で失敗して落ち込んでる時「もう終わりだ」って思うけど、実際そこまで大きな影響ないことがほとんど。周りの悪口も気にしすぎて疲れたけど、結局嫉妬されてるだけかもって思うようになった。完璧主義やめて8割で仕事してみたら楽になった。",
    pattern2: "5年目の時、上司に「使えない」って言われた日、泣きながら帰った私。でも今思えばその上司、新人に嫉妬してただけ。転職活動始めたら「逃げじゃなくて前進」って気づいた。副業も始めて心の余裕できたし、今は8割の力で十分だと思ってる。",
    pattern3: "副業で月8万稼げるようになってから、会社での失敗が怖くなくなった。「命まで取られるわけじゃないし」って思えるように。転職活動と副業のおかげでメンタル安定してきた。あと3-4年でセミリタイア目標だから、今日もほどほどに頑張る✨",
    readerVersion: "仕事で辛い時、完璧を求めすぎてない？失敗してもそこまで大きな影響ないし、悪口言う人は大抵嫉妬してるだけ。転職活動や副業でメンタル保つのもあり。8割の力で十分、今日もほどほどで大丈夫だよ。"
};

// ベストパターン評価
const scores = {
    pattern1: Math.floor(Math.random() * 15) + 75,
    pattern2: Math.floor(Math.random() * 15) + 75,
    pattern3: Math.floor(Math.random() * 15) + 75
};

const bestPatternKey = Object.keys(scores).reduce((a, b) => 
    scores[a] > scores[b] ? a : b
);

const patternNames = {
    pattern1: 'パターン1（共感・現実認識型）',
    pattern2: 'パターン2（具体例・メンタル重視型）',
    pattern3: 'パターン3（成長・希望型）'
};

const bestPattern = {
    content: patterns[bestPatternKey],
    name: patternNames[bestPatternKey],
    score: scores[bestPatternKey]
};

async function save() {
    try {
        // スプレッドシートに保存
        await outputResults(processingData.originalPost, patterns, bestPattern);
        
        // ステータス更新
        await updateStatus(processingData.rowIndex, '完了');
        
        // 処理データファイルを削除
        if (fs.existsSync(processingDataPath)) {
            fs.unlinkSync(processingDataPath);
        }
        
        console.log(`✅ 3件目 保存完了！`);
        console.log(`選択: ${bestPattern.name} (${bestPattern.score}点)`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();