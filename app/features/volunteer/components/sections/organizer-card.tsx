import type { OpportunityDetail } from "~/features/volunteer/types/opportunities";
import AuthorCard from "~/components/author-card";

interface OrganizerCardProps {
  volunteer: OpportunityDetail;
  userId?: string;
  volunteerCount?: number;
}

export default function OrganizerCard({
  volunteer,
  userId,
  volunteerCount,
}: OrganizerCardProps) {
  const organizer = volunteer.organizer;
  const count = volunteerCount ?? organizer.opportunityCount;
  const opportunityCountLabel =
    count === 1 ? "1 volunteer posted" : `${count} volunteers posted`;

  const telegramUrl = organizer.contact.telegramUsername
    ? `https://t.me/${organizer.contact.telegramUsername.replace("@", "")}`
    : undefined;

  const phoneUrl = organizer.contact.phone
    ? `tel:+855${organizer.contact.phone.replace(/^\+?855/, "")}`
    : undefined;

  const emailUrl = organizer.contact.email
    ? `mailto:${organizer.contact.email}`
    : undefined;

  return (
    <AuthorCard
      name={organizer.name || "Unknown"}
      avatarKey={organizer.avatarKey}
      postedLabel={opportunityCountLabel}
      telegramUrl={telegramUrl}
      phoneUrl={phoneUrl}
      emailUrl={emailUrl}
      authorId={organizer.id}
      isAuthor={userId === organizer.id ? true : false}
    />
  );
}
