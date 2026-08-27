"""
Seeds the database with:
  - a lead account (you) and a few member accounts
  - a realistic starter checklist of ASR/scrutineering gates, grouped by
    category, based on the kinds of items Formula Bharat's Autonomous/ADS
    ruleset scrutineering actually inspects.

Run with:  python seed.py
(Re-running is safe-ish: it skips creation if the lead email already exists.)

IMPORTANT: The exact gate list here is a reasonable *starting* checklist
based on common autonomous-vehicle scrutineering categories (kill-switch,
E-stop, LiDAR/camera mounting, brake actuation redundancy, wiring/labeling,
software state-machine behavior, etc). Cross-check every item against the
current-year official Formula Bharat ASR rulebook before competition —
rules change year to year and this is not a substitute for the rulebook.
"""
from datetime import datetime, timedelta

from app.database import SessionLocal, engine, Base
from app import models, auth

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# ---------- Users ----------

def get_or_create_user(name, email, password, role, subsystem=None):
    user = db.query(models.User).filter(models.User.email == email).first()
    if user:
        return user
    user = models.User(
        name=name,
        email=email,
        hashed_password=auth.hash_password(password),
        role=role,
        subsystem=subsystem,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


lead = get_or_create_user("ASR Lead", "lead@team.com", "changeme123", models.RoleEnum.lead)
braking_owner = get_or_create_user("Braking Owner", "braking@team.com", "changeme123", models.RoleEnum.member, "Braking")
sensors_owner = get_or_create_user("Sensors Owner", "sensors@team.com", "changeme123", models.RoleEnum.member, "Sensors")
electrical_owner = get_or_create_user("Electrical Owner", "electrical@team.com", "changeme123", models.RoleEnum.member, "Electrical")
software_owner = get_or_create_user("Software Owner", "software@team.com", "changeme123", models.RoleEnum.member, "Software")
mech_owner = get_or_create_user("Mechanical Owner", "mechanical@team.com", "changeme123", models.RoleEnum.member, "Mechanical")

print("Seeded users. Login as lead@team.com / changeme123")

# ---------- Gates (the actual checklist / "dataset") ----------

today = datetime.utcnow()

GATES = [
    # category, title, description, owner, days_until_due
    ("Braking", "Autonomous Emergency Brake (AEB) functional test",
     "Demonstrate AEB brings vehicle to a full stop from target speed within spec distance, triggered by the ADS.",
     braking_owner, 10),
    ("Braking", "Brake actuator redundancy check",
     "Verify secondary/backup brake actuation path engages if primary fails.",
     braking_owner, 14),
    ("Braking", "Service brake + autonomous brake share verification",
     "Confirm autonomous braking uses the same (or equally rated) braking circuit as the service brake per rules.",
     braking_owner, 12),
    ("Braking", "Brake light activation on autonomous braking",
     "Brake lights must illuminate whenever the ADS commands braking, not just on driver pedal input.",
     braking_owner, 12),

    ("Sensors", "LiDAR mounting torque-checked and documented",
     "All LiDAR mounting bolts torqued to spec, photo of torque wrench reading + mount included as evidence.",
     sensors_owner, 9),
    ("Sensors", "Camera FOV and mounting rigidity verified",
     "Confirm camera field of view covers required detection zone and mount does not vibrate/shift under motion.",
     sensors_owner, 9),
    ("Sensors", "Sensor suite power isolation confirmed",
     "Sensor stack powered from a circuit that dies cleanly on E-stop / remote kill activation.",
     sensors_owner, 11),
    ("Sensors", "GPS/IMU sanity check log",
     "Log showing GPS+IMU fused position stays within tolerance over a test lap.",
     sensors_owner, 15),

    ("Electrical", "Remote kill-switch wiring inspected",
     "Wiring from RF receiver to main relay inspected, connectors secured, no chafe points, photo evidence attached.",
     electrical_owner, 7),
    ("Electrical", "Remote kill-switch functional range test",
     "Confirm kill-switch cuts power to drive + steering actuators from required distance (per rulebook, typically 50m+ line of sight).",
     electrical_owner, 8),
    ("Electrical", "Master switch / E-stop labeling",
     "All E-stops and the master switch clearly and durably labeled per scrutineering requirements.",
     electrical_owner, 6),
    ("Electrical", "Autonomous state indicator light (ASSI) functional",
     "Blue/yellow/green ASSI light cycles correctly through manual/ready/driving/finished states.",
     electrical_owner, 10),
    ("Electrical", "Wiring harness strain relief and fusing check",
     "All high-current runs fused correctly; harness has strain relief at connector points; no exposed conductors.",
     electrical_owner, 9),

    ("Software", "ADS state machine transition test",
     "Demonstrate correct transitions: Manual -> AS Ready -> AS Driving -> AS Finished/Emergency, matching ASSI light.",
     software_owner, 13),
    ("Software", "Mission abort / emergency stop software path",
     "Software E-stop trigger (not just hardware) brings vehicle to safe stop and logs the event.",
     software_owner, 13),
    ("Software", "Watchdog / heartbeat timeout behavior",
     "If perception or planning node stops publishing, system falls back to safe-stop within spec time.",
     software_owner, 16),
    ("Software", "Data logging for scrutineering review",
     "Autonomous run produces a log (speed, steering, brake commands, sensor health) reviewable by scrutineers.",
     software_owner, 16),

    ("Mechanical", "Actuator (steering/throttle/brake) mounting inspection",
     "All autonomous actuators mechanically secured, no interference with driver controls, photo evidence attached.",
     mech_owner, 8),
    ("Mechanical", "Emergency stop button accessibility & mounting",
     "E-stop buttons reachable and mounted per spec height/location, not obstructed.",
     mech_owner, 7),
    ("Mechanical", "ADS hardware enclosure / IP rating check",
     "Compute + power electronics enclosure meets required ingress protection rating for wet-track running.",
     mech_owner, 14),
]

created = 0
for category, title, description, owner, days_out in GATES:
    exists = db.query(models.Gate).filter(models.Gate.title == title).first()
    if exists:
        continue
    gate = models.Gate(
        title=title,
        category=category,
        description=description,
        status=models.StatusEnum.not_started,
        assigned_to=owner.id,
        due_date=today + timedelta(days=days_out),
    )
    db.add(gate)
    created += 1

db.commit()
print(f"Seeded {created} gates.")
db.close()
