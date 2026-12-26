import test from 'node:test'; import assert from 'node:assert/strict';
import { episodeNumber, episodeTitle, seasonNumber } from '../engine/tools/episode.mjs';
const cases = [['سبيستون | مغامرات توم سوير | الحلقة 34', 34], ['سبيستون | كرم المخترع الصغير | الحلقة الرابعة والستون', 64], ['سبيستون | توبو جيجيو | الحلقة عشرون', 20],
  ['سبيستون | BeyBlade X | الحلقة الواحدة والخمسون والأخيرة', 51], ['سوبر وينجز الجزء الـ ٤ الحلقة ١ الأولى مدبلجة | Super Wings 4', 1], ['Маша и Медведь Сладкая жизнь (Серия 33) Masha and the Bear', 33],
  ['Masha y el Oso (Capítulo 44)', 44], ['Heidi - Episodio 1', 1], ['سبيستون | تيغ و ليو الحلقة الأولى _ Spacetoon | Leo & Teg Ep. 1', 1], ['BeyBattle Burst Evolution Ep1 - Spacetoon', 1],
  ['سبيستون | X | الحلقة الثانية عشرة', 12], ['سبيستون | غورميتي - المجموعة الرابعة', null]];
for (const [t, n] of cases) test(t, () => assert.equal(episodeNumber(t), n));
test('الجزء من العنوان', () => { assert.equal(seasonNumber('سبيستون | النمر هاني | الجزء الثاني | الحلقة 1'), 2); assert.equal(seasonNumber('سبيستون | النمر هاني | الحلقة 1'), null); });
test('عنوان الحلقة', () => { assert.equal(episodeTitle('سبيستون | البؤساء | الحلقة 1 | فراق الأم وطفلتها', ['البؤساء']), 'فراق الأم وطفلتها'); assert.equal(episodeTitle('سبيستون | البؤساء | الحلقة 2', ['البؤساء']), ''); });
test('العنوان بين قوسين', () => assert.equal(episodeTitle('مغامرات سندباد الحلقة الثالثة 3 ( العنقاء) جودة عالية Full Hd', ['مغامرات سندباد']), 'العنقاء'));
test('أرقام مكتوبة بصيغ مختلفة', () => { assert.equal(episodeNumber('كرتون أسطورة زورو الحلقة الواحد والعشرون'), 21); assert.equal(episodeNumber('المسلسل الكرتوني ولد حرًا الثالثة و العشرون'), 23); });
