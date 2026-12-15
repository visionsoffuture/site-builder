// The index identifies a repeated illustration (e.g. the second bouquet).
function slot(key, label, selector, index = 0, only = '') {
  return { key, label, selector, index, only };
}

export const slots = {
  atlas: [
    slot('hero', 'სვანეთის პანორამა მზის ჩასვლისას', '.scape'),
    slot('svaneti', 'უშგული და სვანური კოშკები', '.art-svaneti', 0, 'web'),
    slot('kumano', 'კუმანო კოდოს ტყის ბილიკი', '.art-kumano'),
    slot('azores', 'აზორის კუნძულების ტბა', '.art-azores'),
    slot('lofoten', 'ლოფოტენის ფიორდი და წითელი სახლები', '.art-lofoten'),
  ],
  noir: [
    slot('hero', 'სუნამო N°07 მუქ ფონზე', '.hero__stage, .n-hero'),
    slot('ambre', 'Ambre Nuit · N°03', '.card__stage'),
    slot('rose', 'Rose Fumée · N°05', '.card__stage', 1),
    slot('cendre', 'Cendre · N°09', '.card__stage', 2),
    slot('atelier', 'სუნამოს სახელოსნო გრასში', '.story__media', 0, 'web'),
  ],
  lumen: [
    slot('hero', 'მუქი აბსტრაქტული ფონი ლურჯი შუქით', '.aurora'),
    slot('avatar', 'პროფილის პორტრეტი', '.p-avatar', 0, 'phone'),
    slot('footer', 'დასკვნითი ბლოკის ფონი', '.cta__panel', 0, 'web'),
  ],
  terra: [
    slot('hero', 'სახლის ფასადი თაღოვან ჩარჩოში', '.window'),
    slot('casa-alba', 'Casa Alba · თეთრი სახლი', '.thumb'),
    slot('library', 'Stone Library · ყაზბეგი', '.thumb', 1),
    slot('olive', 'Olive Court · სასტუმრო', '.thumb', 2),
    slot('long-house', 'The Long House · მარანი', '.thumb', 3, 'web'),
    slot('courtyard', 'Casa Alba · ეზო აუზით', '.plate', 0, 'web'),
  ],
  koyo: [
    slot('hero', 'მატჩას ფინჯანი და ჩაის ცერემონია', '.hero__art'),
    slot('matcha', 'Matcha Hikari', '.tin'),
    slot('hojicha', 'Hōjicha Ember', '.tin', 1),
    slot('sencha', 'Sencha Asa', '.tin', 2),
    slot('genmaicha', 'Genmaicha Kome', '.tin', 3, 'web'),
  ],
  volt: [
    slot('hero', 'მანქანის გვერდხედი მუქ ფონზე · 8:3', '.car'),
    slot('battery', 'აკუმულატორის ელემენტები', '.cells', 0, 'web'),
  ],
  offset: [
    slot('hero', 'სტუდიის ფართო ხედი ტექსტის ფონად', '.hero, .o-hero'),
    slot('halo', 'Halo Records · ალბომის ყდა', '.art--halo'),
    slot('mono', 'Mono Ramen · შეფუთვა', '.art--mono'),
    slot('kiln', 'Kiln Ceramics · კერამიკა', '.art--kiln', 0, 'web'),
    slot('pulse', 'Pulse Run Club · კამპანია', '.art--pulse'),
  ],
  nova: [
    slot('hero', 'ღია აბსტრაქტული ფონი', '.mesh'),
    slot('card', 'სტანდარტული ბარათის ტექსტურა', '.card:not(.card--big)'),
    slot('metal', 'მეტალის ბარათის ტექსტურა', '.card--big'),
    slot('avatar', 'პროფილის პორტრეტი', '.p-avatar', 0, 'phone'),
  ],
  solstice: [
    slot('hero', 'ფესტივალი ბათუმის სანაპიროზე', '.hero, .s-hero'),
    slot('beach', 'Main Beach · მთავარი სცენა', '.stage.s-a'),
    slot('pines', 'The Pines · სცენა ტყეში', '.stage.s-b'),
    slot('lighthouse', 'Lighthouse · შუქურა', '.stage.s-c'),
  ],
  aura: [
    slot('hero', 'კანის მოვლის საშუალებების ნაკრები', '.scene'),
    slot('cleanser', 'Cloud Cleanser · გამწმენდი', '.prod__img.p1'),
    slot('serum', 'Serum 01 · შრატი', '.prod__img.p2'),
    slot('cream', 'Barrier Cream · კრემი', '.prod__img.p3'),
    slot('balm', 'Lip Balm · ტუჩის ბალზამი', '.prod__img.p4'),
    slot('niacinamide', 'ნიაცინამიდის ტექსტურა', '.orb--1', 0, 'web'),
    slot('squalane', 'სკვალანის ტექსტურა', '.orb--2', 0, 'web'),
    slot('rosehip', 'ასკილის ზეთი', '.orb--3', 0, 'web'),
  ],
  qvevri: [
    slot('hero', 'ქვევრები კახურ მარანში', '.cellar'),
    slot('rkatsiteli', 'რქაწითელი · 2022', '.wine__stage'),
    slot('saperavi', 'საფერავი · 2021', '.wine__stage', 1),
    slot('mtsvane', 'მწვანე · 2023', '.wine__stage', 2),
  ],
  pixel: [
    slot('hero', 'Neon Drift · ღამის ტრასა', '.crt'),
    slot('neon', 'Neon Drift · თამაშის ყდა', '.cart__art.c1'),
    slot('moss', 'Moss Knight · თამაშის ყდა', '.cart__art.c2'),
    slot('orbit', 'Orbit Café · თამაშის ყდა', '.cart__art.c3'),
  ],
  bloom: [
    slot('hero', 'სეზონური თაიგული ქაღალდში', '.bouquet'),
    slot('romantic', 'The Romantic · ვარდები', '.bq__art'),
    slot('sunday', 'Sunday Sun · მიმოზა', '.bq__art', 1),
    slot('lavender', 'Lavender Hour · ლავანდა', '.bq__art', 2),
    slot('white', 'Quiet White · პიონები', '.bq__art', 3),
  ],
  forma: [
    slot('hero', 'ინტერიერი სავარძლითა და სანათით', '.room'),
    slot('oslo', 'Oslo · მუხის სავარძელი', '.feature__art'),
    slot('seating', 'სავარძლები', '.cat'),
    slot('tables', 'მაგიდები', '.cat', 1),
    slot('storage', 'კარადები', '.cat', 2),
    slot('lighting', 'სანათები', '.cat', 3),
  ],
  pulse: [
    slot('hero', 'ვარჯიშის კადრი აქტივობის რგოლების ფონზე', '.rings, .pu-rings'),
    slot('hiit', 'HIIT · ინტენსიური ვარჯიში', '.wo'),
    slot('mobility', 'Mobility · გაწელვა', '.wo', 1),
    slot('run', 'Easy 5K · სირბილი', '.wo', 2),
    slot('avatar', 'პროფილის პორტრეტი', '.p-avatar', 0, 'phone'),
  ],
};

export function photoList(id) {
  const [hero, ...rest] = slots[id];
  return [hero, { key: 'hero-phone', label: 'მთავარი ფოტო ტელეფონისთვის', only: 'phone' }, ...rest];
}
