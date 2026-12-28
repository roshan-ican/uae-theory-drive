import { QUESTIONS } from '@/lib/questions';
import { TheoryApp } from '@/components/TheoryApp';

export default function HomePage() {
  return <TheoryApp questions={QUESTIONS} />;
}
