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
    pattern1: "29歳になって思うのは「私の人生なんだからうまくいく」って強気でいてもいいかもってこと。3年前は転職失敗して落ち込んでたけど、結果的に副業始めるきっかけになって今の方がいい。辛い時期があっても、案外プラスに変わるもんだよね",
    pattern2: "去年、パワハラ上司との関係に悩んで毎日泣いてたけど、今思えばあの経験があったから「理不尽な扱いはもう受けない」って決められた。あの頃は地獄だったけど、結果的に自分を強くしてくれたのかもしれない。なんだかんだ女は強い",
    pattern3: "昔は失敗するたび「私はダメ」って思ってたけど、副業で会社の給料と同じくらい稼げるようになってから「私の人生、うまくいかないはずない」って思えるようになった。辛いことも最終的にはプラスに変えられる。あと3年でセミリタイア予定だし",
    readerVersion: "辛い時があっても大丈夫。人生って意外とうまくいくようにできてるから。失恋も仕事の失敗も、後になって「あれがあったから今がある」って思える日が来る。女の人って思ってるより強いし、プラスに変える力を持ってると思う"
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
        
        console.log(`✅ 2/5件目 保存完了！（新ルール適用）`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();