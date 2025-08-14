const { outputResults, updateStatus, evaluatePatterns } = require('./save_results.js');
const fs = require('fs');
const path = require('path');

// 現在の処理データを読み込み
const processingDataPath = path.join(__dirname, 'current_processing.json');
if (!fs.existsSync(processingDataPath)) {
    console.error('❌ 処理データが見つかりません');
    process.exit(1);
}

const processingData = JSON.parse(fs.readFileSync(processingDataPath, 'utf8'));

// 投稿パターン（新ルール「独り言感＋親しみやすさ強化」適用）
const patterns = {
    pattern1: "今日も担当外の資料作り押し付けられて「すみません」って謝った私。3年前なら「当然でしょ」って思ってたけど、今は「なんで私が謝る必要あるの？」って疑問に感じる。毎日理不尽に謝るために会社行ってるわけじゃないのに。こういう職場、みんなも疲れるよね",
    pattern2: "5年目の時、何をやっても「いや、違う」って否定される上司にメンタルやられて胃炎になった。その時気づいたのは「残業がきついんじゃなくて、理不尽がきつい」ってこと。心が壊れそうな職場にしがみつく理由なんて、本当はないんだよなあ",
    pattern3: "昔は理不尽な扱い受けても「我慢が仕事」って思ってたけど、副業で会社の給料と同じくらい稼げるようになってから「なんでこんな扱い受けなきゃいけないの？」って思えるようになった。あと3年でセミリタイア予定だから、理不尽な職場とはもうすぐサヨナラ",
    readerVersion: "理不尽を我慢するために働いてるわけじゃないよ。悪くないのに謝ったり、意味不明な作業させられたり、何をやっても否定されたり。心が限界になる前に、そういう職場からは距離を置いてもいいと思う"
};

async function save() {
    try {
        // 新しい評価システムでベストパターン選択
        const bestPattern = evaluatePatterns(patterns);
        
        console.log('🎭 新ルール「独り言感＋親しみやすさ強化」適用結果:');
        console.log(`📊 ベストパターン: ${bestPattern.name}`);
        console.log(`📈 総合スコア: ${bestPattern.score}/100点`);
        
        if (bestPattern.details) {
            console.log('📋 詳細評価:');
            console.log(`  • 独り言感: ${bestPattern.details.独り言感}/30点`);
            console.log(`  • 成長ストーリー: ${bestPattern.details.成長ストーリー}/25点`);
            console.log(`  • 体験談具体性: ${bestPattern.details.体験談具体性}/20点`);
            console.log(`  • 親しみやすさ: ${bestPattern.details.親しみやすさ}/15点`);
            console.log(`  • あぴらしさ: ${bestPattern.details.あぴらしさ}/10点`);
        }
        
        // スプレッドシートに保存
        await outputResults(processingData.originalPost, patterns, bestPattern);
        
        // ステータス更新
        await updateStatus(processingData.rowIndex, '完了');
        
        // 処理データファイルを削除
        if (fs.existsSync(processingDataPath)) {
            fs.unlinkSync(processingDataPath);
        }
        
        console.log(`✅ 1/5件目 保存完了！（新ルール適用）`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();