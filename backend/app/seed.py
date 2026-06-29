from sqlalchemy.orm import Session

from .auth import hash_password
from .models import (
    Contact,
    Conversation,
    ConversationParticipant,
    ConversationType,
    Message,
    MessageStatus,
    ParticipantRole,
    User,
)


def seed_database(db: Session):
    if db.query(User).count() > 0:
        return

    users_data = [
        {"phone": "+15550010001", "username": "alice", "display_name": "Alice Johnson", "password": "password123"},
        {"phone": "+15550010002", "username": "bob", "display_name": "Bob Smith", "password": "password123"},
        {"phone": "+15550010003", "username": "carol", "display_name": "Carol Williams", "password": "password123"},
        {"phone": "+15550010004", "username": "david", "display_name": "David Brown", "password": "password123"},
        {"phone": "+15550010005", "username": "emma", "display_name": "Emma Davis", "password": "password123"},
    ]

    users = []
    for u in users_data:
        user = User(
            phone=u["phone"],
            username=u["username"],
            display_name=u["display_name"],
            password_hash=hash_password(u["password"]),
            avatar_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={u['username']}",
            bio="Hey there! I'm using Signal Clone.",
        )
        db.add(user)
        users.append(user)
    db.flush()

    # Contacts
    contact_pairs = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 4), (2, 3), (2, 4), (3, 4)]
    for a, b in contact_pairs:
        db.add(Contact(user_id=users[a].id, contact_user_id=users[b].id))
        db.add(Contact(user_id=users[b].id, contact_user_id=users[a].id))

    # Direct conversations
    def create_direct(u1: User, u2: User) -> Conversation:
        conv = Conversation(type=ConversationType.DIRECT)
        db.add(conv)
        db.flush()
        for u in [u1, u2]:
            db.add(ConversationParticipant(conversation_id=conv.id, user_id=u.id, role=ParticipantRole.MEMBER))
        return conv

    conv_alice_bob = create_direct(users[0], users[1])
    conv_alice_carol = create_direct(users[0], users[2])
    conv_bob_emma = create_direct(users[1], users[4])

    direct_messages = [
        (conv_alice_bob, users[0], "Hey Bob! How are you doing?"),
        (conv_alice_bob, users[1], "Hey Alice! I'm great, thanks for asking 😊"),
        (conv_alice_bob, users[0], "Want to grab coffee tomorrow?"),
        (conv_alice_bob, users[1], "Sure! How about 10 AM at the usual place?"),
        (conv_alice_carol, users[2], "Hi Alice! Did you finish the project?"),
        (conv_alice_carol, users[0], "Almost done! I'll send it tonight."),
        (conv_alice_carol, users[2], "Awesome, thanks!"),
        (conv_bob_emma, users[4], "Emma, are you coming to the meeting?"),
        (conv_bob_emma, users[1], "Yes! I'll be there in 5 minutes."),
    ]

    for conv, sender, content in direct_messages:
        db.add(
            Message(
                conversation_id=conv.id,
                sender_id=sender.id,
                content=content,
                status=MessageStatus.READ,
            )
        )

    # Group conversation
    group = Conversation(
        type=ConversationType.GROUP,
        name="Weekend Plans",
        avatar_url="https://api.dicebear.com/7.x/identicon/svg?seed=WeekendPlans",
    )
    db.add(group)
    db.flush()

    for i, u in enumerate(users[:4]):
        role = ParticipantRole.ADMIN if i == 0 else ParticipantRole.MEMBER
        db.add(ConversationParticipant(conversation_id=group.id, user_id=u.id, role=role))

    group_messages = [
        (users[0], "Hey everyone! Any plans for the weekend?"),
        (users[1], "I'm thinking hiking on Saturday 🥾"),
        (users[2], "Count me in! What trail?"),
        (users[3], "Mount Tam looks great this time of year"),
        (users[0], "Perfect! Let's meet at 8 AM Saturday"),
        (users[1], "I'll bring snacks 🍪"),
    ]

    for sender, content in group_messages:
        db.add(
            Message(
                conversation_id=group.id,
                sender_id=sender.id,
                content=content,
                status=MessageStatus.DELIVERED,
            )
        )

    db.commit()
    print("Database seeded successfully with 5 users, contacts, conversations, and messages.")
