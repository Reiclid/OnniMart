// Інтеграційний тест запису й відкату автоприйнять нейромережі (MATCH-03, P3) на справжній PostgreSQL.
// Модель не потрібна: рішення готові, перевіряється лише запис.
//   TEST_DATABASE_URL=postgresql://…/onnimart_it bun run test:int
import {
  revertNeural,
  writeNeural,
} from '../src/modules/catalog/matching/neural/neural-queue';
import { PrismaService } from '../src/prisma/prisma.service';

const url = process.env.TEST_DATABASE_URL;
const OWN = '4820000000011';
const SHARED = '4820000000028';

(url ? describe : describe.skip)(
  'автоприйняття нейромережею на PostgreSQL',
  () => {
    let prisma: PrismaService;
    let variantId: string;
    let otherVariantId: string;
    let listingId: string;
    let candidateId: string;

    beforeAll(async () => {
      if (!/_it|test/.test(url!)) {
        throw new Error(
          'TEST_DATABASE_URL має вказувати на тестову базу (_it / test)',
        );
      }
      process.env.DATABASE_URL = url;
      prisma = new PrismaService();
      await prisma.$executeRawUnsafe(`
      TRUNCATE matching_rules, match_rule_hits, match_runs, match_keys, match_candidates, price_snapshots, scrape_runs,
        barcodes, listings, product_variants, products, product_lines, brands, stores,
        store_chains, countries, subscriptions, users RESTART IDENTITY CASCADE`);
      await prisma.country.create({
        data: { code: 'UA', name: 'Україна', currency: 'UAH' },
      });
      const chain = (slug: string) =>
        prisma.storeChain.create({
          data: {
            slug,
            name: slug,
            website: `https://${slug}.example`,
            countryCode: 'UA',
            currency: 'UAH',
          },
        });
      const novus = await chain('novus');
      const silpo = await chain('silpo');
      const variant = async (slug: string) =>
        (
          await prisma.productVariant.create({
            data: {
              label: '300 г',
              product: { create: { name: slug, slug } },
            },
          })
        ).id;
      variantId = await variant('yogurt-galychyna-polunytsia');
      otherVariantId = await variant('yogurt-galychyna-persyk');
      // Silpo вже у фасуванні зі спільним штрихкодом
      await prisma.listing.create({
        data: {
          chainId: silpo.id,
          externalId: 's1',
          rawName: 'Йогурт Галичина полуничний 2,5% 300 г',
          barcodes: [SHARED],
          variantId,
          matchStatus: 'AUTO_MATCHED',
          matchMethod: 'BARCODE',
        },
      });
      await prisma.barcode.create({
        data: { gtin: SHARED, variantId, source: 'silpo' },
      });
      const listing = await prisma.listing.create({
        data: {
          chainId: novus.id,
          externalId: 'n1',
          rawName: 'Йогурт Галичина полуниця 2,5% 300г',
          barcodes: [OWN, SHARED],
        },
      });
      listingId = listing.id;
      const [c1] = await Promise.all([
        prisma.matchCandidate.create({
          data: { listingId, variantId, score: 0.8 },
        }),
        prisma.matchCandidate.create({
          data: { listingId, variantId: otherVariantId, score: 0.7 },
        }),
      ]);
      candidateId = c1.id;
    }, 30_000);

    afterAll(async () => {
      await prisma?.$disconnect();
    });

    it('--write: картка у фасуванні NEURAL, штрихкоди додано, пропозиції видалено, спрацювання записано', async () => {
      const accept = { listingId, candidateId, variantId, p: 0.987 };
      expect(await writeNeural(prisma, accept)).toBe(true);
      const listing = await prisma.listing.findUniqueOrThrow({
        where: { id: listingId },
      });
      expect(listing).toMatchObject({
        variantId,
        matchStatus: 'AUTO_MATCHED',
        matchMethod: 'NEURAL',
        matchScore: 0.987,
      });
      expect(
        (await prisma.barcode.findMany({ where: { variantId } }))
          .map((b) => b.gtin)
          .sort(),
      ).toEqual([OWN, SHARED]);
      expect(await prisma.matchCandidate.count({ where: { listingId } })).toBe(
        0,
      );
      expect(
        await prisma.matchRuleHit.findMany({
          where: { listingId },
          select: { rule: true, decision: true },
        }),
      ).toEqual([{ rule: 'neural', decision: 'fuzzy' }]);
      // Повторний запуск (кандидата вже немає) — пропуск, без помилки
      expect(await writeNeural(prisma, accept)).toBe(false);
    });

    it('--revert: картка знову в зіставленні, її штрихкод прибрано, чужий лишився, пара не відхилена', async () => {
      expect(await revertNeural(prisma, new Date(Date.now() + 60_000))).toBe(0);
      expect(await revertNeural(prisma)).toBe(1);
      const listing = await prisma.listing.findUniqueOrThrow({
        where: { id: listingId },
      });
      expect(listing).toMatchObject({
        variantId: null,
        matchStatus: 'PENDING',
        matchMethod: null,
        matchScore: null,
      });
      expect(
        (await prisma.barcode.findMany({ where: { variantId } })).map(
          (b) => b.gtin,
        ),
      ).toEqual([SHARED]);
      expect(
        await prisma.matchCandidate.count({ where: { status: 'REJECTED' } }),
      ).toBe(0);
      expect(await revertNeural(prisma)).toBe(0);
    });

    it('штрихкод картки належить іншому фасуванню — не записується', async () => {
      await prisma.barcode.create({
        data: { gtin: OWN, variantId: otherVariantId, source: 'auchan' },
      });
      const c = await prisma.matchCandidate.create({
        data: { listingId, variantId, score: 0.8 },
      });
      expect(
        await writeNeural(prisma, {
          listingId,
          candidateId: c.id,
          variantId,
          p: 0.99,
        }),
      ).toBe(false);
      expect(
        (await prisma.listing.findUniqueOrThrow({ where: { id: listingId } }))
          .variantId,
      ).toBeNull();
    });
  },
);
