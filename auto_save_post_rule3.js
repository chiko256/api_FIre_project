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

// 投稿パターン（新ルール「独り言感＋親しみやすさ強化」適用 - 3件目はセミリタイア夢投稿候補）
const patterns = {
    pattern1: "月曜の朝、また満員電車に乗りながら「あと3年でこの生活おしまい」って考えてた。今は会社員だけど、これはメインじゃなくて生活費稼ぎのサブクエスト。本当の人生はセミリタイア後に始まる。そう思うと今日も頑張れそう",
    pattern2: "去年まで「会社辞めるなんて無理」って思ってたけど、今は副業で会社の給料と同じくらい稼げるから「辞めても大丈夫かも」って思えるようになった。お金の心配がなくなると、心に余裕ができるもんだなあ。仕事への向き合い方も変わった",
    pattern3: "エクセルで計算したら、あと3年で3500万円貯まる見込み。32歳でセミリタイア、朝10時起床、好きな時にカフェでまったり。副業収入も順調だし、夢じゃなくて計画として見えてきた✨ 週5労働は人生のサブクエスト、メインはこれから",
    readerVersion: "仕事が辛い時は「これはメインじゃない」って思ってもいいかも。会社員はお金稼ぎの手段で、人生のメインクエストは他にある。会社なんていつでも辞められるし、意外とみんなあっさりしてるから大丈夫だよ"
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
        
        console.log(`✅ 3/5件目 保存完了！（新ルール適用）`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();