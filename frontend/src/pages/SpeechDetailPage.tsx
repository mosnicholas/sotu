import { useParams } from "react-router";

function SpeechDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <main className="page page--speech-detail">
      <h1>Speech Detail</h1>
      <p>Deep dive into speech {id}.</p>
    </main>
  );
}

export default SpeechDetailPage;
