const { evaluatePatterns } = require('./save_results.js');

// テスト用の投稿パターン
const testPatterns = {
    pattern1: "毎朝満員電車で泣きそうな顔してる人見ると、私も同じだなって思う。会社では普通の顔してるけど、心の中は「もう無理」って叫んでる。でもお金ないから辞められないし、みんな同じ顔して耐えてるんだよね。",
    pattern2: "先週上司に3時間説教された後も、普通に「お疲れ様です」って言った私。家で泣いたけど次の日も普通に出社。副業で会社の給料と同じくらい稼げるようになって「いつでも辞められる」って思えるようになったら、なんか心に余裕できた。",
    pattern3: "副業収入が会社の給料に近づいてから、理不尽な上司にも冷静でいられるようになった。「いつでも辞められる」って心の支えがあると、人にも優しくなれる。あと3-4年で3500万円貯めてセミリタイアの計画も順調✨",
    readerVersion: "職場でどんなに辛くても、みんな普通の顔してるよね。でも心の中では限界って人ばかり。いつでも辞められるって選択肢があるだけで、気持ちに余裕が生まれて、人にも優しくなれるんだと思う。"
};

console.log('🔍 新しい評価システムのテスト');
console.log('='.repeat(60));

try {
    const result = evaluatePatterns(testPatterns);
    
    console.log('\n📊 評価結果:');
    console.log(`🏆 ベストパターン: ${result.name}`);
    console.log(`📈 総合スコア: ${result.score}/100点`);
    
    if (result.details) {
        console.log('\n📋 詳細評価:');
        console.log(`  • あぴらしさ: ${result.details.apiらしさ}/30点`);
        console.log(`  • 共感度: ${result.details.共感度}/25点`);
        console.log(`  • 希望度: ${result.details.希望度}/20点`);
        console.log(`  • 自然さ: ${result.details.自然さ}/15点`);
        console.log(`  • 独自性: ${result.details.独自性}/10点`);
    }
    
    console.log('\n✅ 評価システムは正常に動作しています！');
    
} catch (error) {
    console.error('❌ エラーが発生しました:', error.message);
}