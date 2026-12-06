export default function NotFound({ what }) {
  return (
    <div className="nf">
      <p>Nothing called “{what}” here.</p>
      <a href="/games">All games</a>
    </div>
  );
}
