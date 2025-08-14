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

// 投稿パターン（新評価システムで判定）
const patterns = {
    pattern1: "仕事で疲れて帰った日に「私って何のために働いてるんだろう」って思う。会社員7年目になって気づいたのは、仕事は生活の手段であって人生の全てじゃないってこと。毎日残業してた頃、仕事が私だと勘違いしてたな。",
    pattern2: "5年目の時、上司に「君の人生は仕事だ」って言われて本気で信じてた私。でも胃炎で倒れた時、会社は普通に回ってた。その時やっと「私は仕事のために生きてるんじゃない」って気づいた。副業始めたのもその頃から。",
    pattern3: "副業で会社の給料と同じくらい稼げるようになって「仕事が全てじゃない」って実感できた。辛い会社から離れるのは逃げじゃなくて、幸せになるための努力。あと3-4年で3500万円貯めて、本当に好きなことして生きる予定✨",
    readerVersion: "仕事と自分の人生、どっちが大切？私は29歳になって、仕事は手段であって人生の全てじゃないって気づいた。辛いことから離れるのは逃げじゃない。自分が幸せになるための当然の選択だと思う。"
};

async function save() {
    try {
        // 新しい評価システムでベストパターン選択
        const bestPattern = evaluatePatterns(patterns);
        
        console.log('🔍 新評価システムによる詳細スコア:');
        console.log(`📊 ベストパターン: ${bestPattern.name}`);
        console.log(`📈 総合スコア: ${bestPattern.score}/100点`);
        
        if (bestPattern.details) {
            console.log('📋 詳細評価:');
            console.log(`  • あぴらしさ: ${bestPattern.details.apiらしさ}/30点`);
            console.log(`  • 共感度: ${bestPattern.details.共感度}/25点`);
            console.log(`  • 希望度: ${bestPattern.details.希望度}/20点`);
            console.log(`  • 自然さ: ${bestPattern.details.自然さ}/15点`);
            console.log(`  • 独自性: ${bestPattern.details.独自性}/10点`);
        }
        
        // スプレッドシートに保存
        await outputResults(processingData.originalPost, patterns, bestPattern);
        
        // ステータス更新
        await updateStatus(processingData.rowIndex, '完了');
        
        // 処理データファイルを削除
        if (fs.existsSync(processingDataPath)) {
            fs.unlinkSync(processingDataPath);
        }
        
        console.log(`✅ 1/2件目 保存完了！`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();