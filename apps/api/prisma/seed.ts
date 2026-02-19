import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create sample prompts
  const prompt1 = await prisma.prompt.upsert({
    where: { id: 'seed-prompt-1' },
    update: {},
    create: {
      id: 'seed-prompt-1',
      title: 'Haiku Generator',
      description: 'Generates haiku poems from a given theme',
      tags: ['poetry', 'creative', 'haiku'],
    },
  });

  await prisma.promptVersion.upsert({
    where: { promptId_versionNumber: { promptId: prompt1.id, versionNumber: 1 } },
    update: {},
    create: {
      promptId: prompt1.id,
      versionNumber: 1,
      content: 'Write a haiku about {{theme}}. Follow the 5-7-5 syllable structure. Be evocative and use nature imagery.',
      modelId: 'gpt-4o',
      temperature: 0.9,
      maxTokens: 256,
      systemMessage: 'You are an expert haiku poet with deep knowledge of Japanese poetic traditions.',
    },
  });

  const prompt2 = await prisma.prompt.upsert({
    where: { id: 'seed-prompt-2' },
    update: {},
    create: {
      id: 'seed-prompt-2',
      title: 'Document Summarizer',
      description: 'Summarizes long documents into concise bullet points',
      tags: ['summarization', 'productivity', 'nlp'],
    },
  });

  await prisma.promptVersion.upsert({
    where: { promptId_versionNumber: { promptId: prompt2.id, versionNumber: 1 } },
    update: {},
    create: {
      promptId: prompt2.id,
      versionNumber: 1,
      content: 'Summarize the following document in 5-7 clear bullet points. Focus on key insights and actionable information.\n\nDocument:\n{{document}}',
      modelId: 'gpt-4o-mini',
      temperature: 0.3,
      maxTokens: 1024,
    },
  });

  // Create sample text source
  const source = await prisma.source.upsert({
    where: { checksum: 'seed-checksum-001' },
    update: {},
    create: {
      id: 'seed-source-1',
      name: 'Sample Poem Collection',
      type: 'TEXT',
      status: 'COMPLETED',
      checksum: 'seed-checksum-001',
      rawText: 'The fog comes\non little cat feet.\nIt sits looking over harbor and city\non silent haunches\nand then moves on.\n\n— Carl Sandburg',
      cleanedText: 'The fog comes on little cat feet.\nIt sits looking over harbor and city on silent haunches and then moves on.\n— Carl Sandburg',
      wordCount: 30,
      tags: ['poetry', 'classic', 'nature'],
    },
  });

  console.log('✅ Seed complete!');
  console.log(`   Prompt 1: ${prompt1.title}`);
  console.log(`   Prompt 2: ${prompt2.title}`);
  console.log(`   Source: ${source.name}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
