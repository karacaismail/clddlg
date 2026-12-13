# Depo kuralları

## Kullanıcı kararı: testsiz ve anında yayın

Kullanıcı bu kararı 11 Aralık 2026 Cuma günü verdi.

- Kullanıcı istemedikçe hiçbir test çalıştırmayın.
- Başka ajanlara da test yaptırmayın.
- Her değişikliği hemen derleyin ve yayımlayın.

## Yayın adımları

1. `npm run build` komutunu çalıştırın.
2. Değişikliği `main` dalına gönderin.
3. `dist` klasörünü `gh-pages` dalına gönderin. Dalda `.nojekyll` dosyası da olsun.

GitHub'da test çalıştıran bir iş akışı eklemeyin.

## Oyun efektleri ve uyarlanan teslim

Kullanıcı 12 Aralık 2026 Cumartesi günü cdxdlg formundaki oyun efektlerini bu forma da istedi. Kullanıcı renklerin cdxdlg formundan farklı olmasını istedi.

- Efektler `src/fx` klasöründedir. Vite bu dosyaları ayrı parçalara böler.
- Sayfa efektleri yalnız iki koşulda indirir: cihaz hareketi azaltmak istemiyor ve veri tasarrufu kapalı.
- Arka plan yıldızları yalnız en az 4 çekirdekli cihazda iner.
- Hizmet işçisi efekt dosyalarını önceden kaydetmez. Cihaz dosyayı indirince hizmet işçisi dosyayı kaydeder.
- Oyun paleti `--color-fx-1` ile `--color-fx-4` tokenlarıdır: nane, lila, şeftali ve tereyağı sarısı.
- Kütüphaneler: anime.js 5.0.1 (MIT), canvas-confetti 1.9.4 (ISC), tsParticles 4.6.0 (MIT), ZzFX 1.4.0 (MIT).
- Ses kapalı başlar. Kişi sağ alttaki "Ses kapalı" düğmesiyle sesi açar.

## Küçük Uzay konsolu ve hazır arka kart

Kullanıcı 13 Aralık 2026 Pazar günü bu iki özelliği clddlg için de istedi.

- Soru ekranı ve sonuç ekranı "Küçük Uzay" oyun konsolunun içinde durur. Kod `src/Deck.tsx` dosyasındadır.
- Konsoldaki ışık, ızgara ve çıkartmalar süstür. Bunlar düğme değildir.
- Arka kart sıradaki soruyu bulanık gösterir. `step` saf bir işlevdir. Arka kart gerçek cevapları değiştirmez.
- Evet ve Hayır sorusunda ön kart sürüklenebilir. Kart sürüklendikçe arka kart netleşir. Sağ "Evet", sol "Hayır" demektir.
