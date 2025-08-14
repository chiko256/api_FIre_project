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

// 投稿パターン（新評価基準テスト - 独り言感＋成長ストーリー重視）
const patterns = {
    pattern1: "今朝も「会社行きたくない」って思いながら支度してた私。2年前なら出社する直前まで憂鬱だったけど、今は「行っちゃえば案外大丈夫」って分かるようになった。行くまでがしんどいだけで、実際始まっちゃえば普通に過ごせるもんだよね",
    pattern2: "去年の春、新しい部署に異動する時のあの憂鬱感を思い出す。1週間前から胃が痛くて「もう無理かも」って思ってたけど、実際始まってみたら意外と順応できた。行く前が一番辛いんだよなあって、あの時気づいた",
    pattern3: "昔は飲み会の誘いも「行きたくない」で即断ってたけど、副業で人付き合いの大切さを学んでから「とりあえず行ってみる」に変わった。行くまでは憂鬱だけど、行けば楽しい時間になることが多い。あと3年でセミリタイア予定だから、今のうちに人脈も大事にしてる",
    readerVersion: "行く前は憂鬱でも、実際行ってみると案外大丈夫だったりするよね。仕事も遊びも、始まってしまえば意外と普通に過ごせる。行くまでが一番しんどい時って、案外みんな経験してると思う"
};

async function save() {
    try {
        // 新しい評価システムでベストパターン選択
        const bestPattern = evaluatePatterns(patterns);
        
        console.log('🎯 新評価基準テスト - 独り言感＋成長ストーリー重視結果:');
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
        
        console.log(`✅ 新評価基準での投稿作成完了！`);
        console.log('\n' + '='.repeat(80));
        console.log('🎉 新しい評価基準が正常に動作しています！');
        console.log('独り言感と成長ストーリーが重視されるようになりました');
        console.log('='.repeat(80));
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();