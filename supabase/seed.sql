-- Seed data for CampusOS (run after schema.sql). Safe to re-run.

insert into public.colleges (id, name, city, type, branches, fees, rating, reality_score, match_percent, tier, placement_rate, avg_package, highest_package, campus_size, naac_grade, established, student_count, faculty_count, image) values
  ('coep', 'COEP Technological University', 'Pune', 'Government', array['Computer Engineering','Mechanical','Civil','E&TC','Electrical']::text[], 90000, 4.8, 95, 98, 'Dream', 95, 11.5, 50.5, '36 acres', 'A+', 1854, 4500, 300, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('vjti', 'VJTI Mumbai', 'Mumbai', 'Government', array['Computer Engineering','IT','Mechanical','Electrical']::text[], 85000, 4.7, 92, 95, 'Dream', 94, 12, 62, '16 acres', 'A', 1887, 3800, 250, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('pict', 'PICT Pune', 'Pune', 'Private', array['Computer Engineering','IT','E&TC']::text[], 115000, 4.5, 88, 90, 'Target', 96, 10.5, 45, '5 acres', 'A+', 1983, 3000, 200, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('mit-wpu', 'MIT-WPU Pune', 'Pune', 'Private', array['Computer Science','Mechanical','Civil','Chemical','E&TC']::text[], 310000, 4.2, 80, 85, 'Safe', 85, 7.5, 44.14, '65 acres', 'A', 1983, 6000, 400, 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('vit', 'VIT Pune', 'Pune', 'Autonomous', array['Computer Engineering','IT','AI & DS','Mechanical']::text[], 190000, 4.4, 85, 88, 'Target', 92, 8.5, 41, '17 acres', 'A++', 1983, 4200, 280, 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('walchand', 'Walchand College of Engineering', 'Sangli', 'Autonomous', array['Computer Science','IT','Mechanical','Civil','Electrical']::text[], 85000, 4.6, 90, null, 'Target', 90, 9.5, 39, '90 acres', 'A', 1947, 3500, 220, 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('rait', 'RAIT Navi Mumbai', 'Mumbai', 'Private', array['Computer Engineering','IT','E&TC','Electronics']::text[], 160000, 4.1, 78, null, 'Safe', 80, 6.5, 30, '5 acres', 'A', 1983, 3200, 180, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('gcoen', 'Government College of Engineering, Nagpur', 'Nagpur', 'Government', array['Computer Science','Mechanical','Civil','Electrical','E&TC']::text[], 75000, 4, 82, null, 'Safe', 75, 6, 25, '12 acres', 'B+', 2016, 1500, 100, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('vnit-nagpur', 'Visvesvaraya National Institute of Technology (VNIT)', 'Nagpur', 'Government', array['Computer Science','Electronics & Communication','Mechanical Engineering','Civil Engineering','Chemical Engineering']::text[], 150000, 4.6, 92, null, 'Dream', 88, 11.5, 64, '215 acres', 'A', 1960, 4500, 320, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('ict-mumbai', 'Institute of Chemical Technology (ICT)', 'Mumbai', 'Autonomous', array['Chemical Engineering','Food Technology','Polymer Engineering','Pharmaceutical Technology']::text[], 90000, 4.7, 95, null, 'Dream', 90, 10, 35, '16 acres', 'A++', 1933, 2200, 150, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('spit-mumbai', 'Sardar Patel Institute of Technology (SPIT)', 'Mumbai', 'Autonomous', array['Computer Engineering','Information Technology','Computer Science & Business Systems','Electronics & Telecommunication']::text[], 170000, 4.5, 89, null, 'Dream', 92, 12, 44, '47 acres', 'A+', 2005, 1800, 120, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('djsce-mumbai', 'Dwarkadas J. Sanghvi College of Engineering', 'Mumbai', 'Autonomous', array['Computer Engineering','Information Technology','Electronics & Telecommunication','Mechanical Engineering','Data Science']::text[], 200000, 4.4, 86, null, 'Target', 89, 9.5, 40, '3 acres', 'A', 1994, 3200, 180, 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('pccoe-pune', 'Pimpri Chinchwad College of Engineering (PCCOE)', 'Pune', 'Autonomous', array['Computer Engineering','Information Technology','Mechanical Engineering','Electronics & Telecommunication','Civil Engineering']::text[], 135000, 4.3, 84, null, 'Target', 85, 6.5, 32, '13 acres', 'A', 1999, 3800, 210, 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('cummins-pune', 'MKSSS''s Cummins College of Engineering for Women', 'Pune', 'Autonomous', array['Computer Engineering','Information Technology','Electronics & Telecommunication','Mechanical Engineering','Instrumentation']::text[], 180000, 4.4, 88, null, 'Target', 91, 8.5, 42, '4 acres', 'A', 1991, 2400, 140, 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('kjsce-mumbai', 'K. J. Somaiya College of Engineering', 'Mumbai', 'Private', array['Computer Engineering','Information Technology','Electronics & Telecommunication','Mechanical Engineering','Artificial Intelligence']::text[], 325000, 4.3, 81, null, 'Target', 83, 8, 25, '65 acres', 'A', 1983, 3500, 220, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('rcoem-nagpur', 'Shri Ramdeobaba College of Engineering and Management', 'Nagpur', 'Autonomous', array['Computer Science','Information Technology','Electronics Engineering','Mechanical Engineering','Civil Engineering']::text[], 160000, 4.3, 83, null, 'Target', 82, 6.2, 28, '20 acres', 'A+', 1984, 4100, 240, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('geca-aurangabad', 'Government College of Engineering, Aurangabad', 'Aurangabad', 'Autonomous', array['Civil Engineering','Mechanical Engineering','Electrical Engineering','Electronics & Telecommunication','Computer Science']::text[], 65000, 4.1, 80, null, 'Target', 72, 5.5, 15, '54 acres', 'A', 1960, 2100, 110, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('gcoea-amravati', 'Government College of Engineering, Amravati', 'Amravati', 'Autonomous', array['Civil Engineering','Mechanical Engineering','Electrical Engineering','Electronics & Telecommunication','Computer Science','Information Technology']::text[], 62000, 4, 78, null, 'Safe', 68, 5, 12.5, '114 acres', 'B++', 1964, 2300, 115, 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('sggs-nanded', 'Shri Guru Gobind Singhji Institute of Engineering and Technology', 'Nanded', 'Autonomous', array['Computer Science','Information Technology','Electronics','Production Engineering','Textile Technology','Chemical Engineering']::text[], 85000, 4.2, 82, null, 'Target', 75, 6, 18, '46 acres', 'A', 1981, 2800, 135, 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('dypcoe-akurdi', 'D. Y. Patil College of Engineering, Akurdi', 'Pune', 'Private', array['Computer Engineering','Information Technology','Mechanical Engineering','Civil Engineering','Robotics & Automation']::text[], 130000, 4, 75, null, 'Safe', 78, 5.2, 21, '10 acres', 'A', 1984, 4500, 260, 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('ycce-nagpur', 'Yeshwantrao Chavan College of Engineering', 'Nagpur', 'Autonomous', array['Computer Technology','Information Technology','Electronics & Telecommunication','Mechanical Engineering','Civil Engineering']::text[], 145000, 4, 76, null, 'Safe', 75, 5.1, 16.5, '14 acres', 'A', 1984, 4600, 245, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('kkwagh-nashik', 'K. K. Wagh Institute of Engineering Education & Research', 'Nashik', 'Private', array['Computer Engineering','Information Technology','Electrical Engineering','Chemical Engineering','Mechanical Engineering']::text[], 125000, 4.1, 78, null, 'Safe', 76, 5, 18, '23 acres', 'A', 1984, 3800, 215, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('tsec-mumbai', 'Thadomal Shahani Engineering College', 'Mumbai', 'Private', array['Computer Engineering','Information Technology','Artificial Intelligence & Data Science','Electronics & Computer Science','Chemical Engineering']::text[], 190000, 4.2, 83, null, 'Target', 85, 8.5, 35, '2 acres', 'A', 1983, 2400, 130, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('crce-mumbai', 'Fr. Conceicao Rodrigues College of Engineering (Bandra)', 'Mumbai', 'Private', array['Computer Engineering','Information Technology','Electronics & Computer Science','Mechanical Engineering']::text[], 165000, 4.1, 80, null, 'Target', 82, 7.5, 24, '3 acres', 'B++', 1984, 1600, 95, 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('fcrit-navimumbai', 'Fr. C. Rodrigues Institute of Technology (Vashi)', 'Navi Mumbai', 'Private', array['Computer Engineering','Information Technology','Mechanical Engineering','Electrical Engineering','Electronics & Telecommunication']::text[], 150000, 4.1, 79, null, 'Safe', 80, 6.5, 18, '7 acres', 'A', 1994, 1800, 110, 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('scoe-pune', 'Sinhgad College of Engineering (Vadgaon)', 'Pune', 'Private', array['Computer Engineering','Mechanical Engineering','Civil Engineering','Chemical Engineering','Biotechnology','Electronics & Telecommunication']::text[], 115000, 3.9, 71, null, 'Safe', 70, 4.8, 15, '50 acres', 'A', 1996, 5000, 280, 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('kit-kolhapur', 'KIT''s College of Engineering (Kolhapur)', 'Kolhapur', 'Autonomous', array['Computer Science','Mechanical Engineering','Civil Engineering','Biotechnology','Electronics & Telecommunication','Environmental Engineering']::text[], 105000, 4, 75, null, 'Safe', 74, 4.8, 12, '30 acres', 'A', 1983, 2600, 150, 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('terna-navimumbai', 'Terna Engineering College', 'Navi Mumbai', 'Private', array['Computer Engineering','Information Technology','Electronics & Telecommunication','Mechanical Engineering','Mechatronics Engineering']::text[], 135000, 3.8, 68, null, 'Safe', 71, 4.5, 14, '5 acres', 'A', 1991, 2900, 160, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('sit-lonavala', 'Sinhgad Institute of Technology', 'Lonavala', 'Private', array['Computer Engineering','Information Technology','Electrical Engineering','Mechanical Engineering','Electronics & Telecommunication']::text[], 110000, 3.7, 65, null, 'Safe', 65, 4.2, 12, '200 acres', 'B++', 2004, 2200, 130, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'),
  ('aissms-pune', 'AISSMS College of Engineering', 'Pune', 'Private', array['Computer Engineering','Chemical Engineering','Civil Engineering','Mechanical Engineering Sandwich','Electrical Engineering','Electronics & Telecommunication']::text[], 135000, 4, 74, null, 'Safe', 73, 5, 18, '11 acres', 'A+', 1992, 3300, 190, 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80')
on conflict do nothing;

-- Seed verified reviews attached to flagship Maharashtra colleges
delete from public.reviews where college_id is null;
insert into public.reviews (college_id, author, year, rating, text, verified)
select v.college_id, v.author, v.year, v.rating, v.text, v.verified
from (values
  ('coep', 'Rahul S.', 'Final Year, CS', 5.0, 'Excellent faculty and placement opportunities. The coding culture is very strong here. Most of my batchmates got placed in top product companies.', true),
  ('coep', 'Priya M.', '3rd Year, IT', 4.0, 'Good infrastructure, though parts of the syllabus could be updated faster. Placements and alumni network are outstanding.', true),
  ('vjti', 'Amit K.', 'Alumni, 2024', 4.5, 'The ROI (Return on Investment) is unbeatable if you secure a seat. The peer group pushes you to excel.', true),
  ('pict', 'Neha J.', '2nd Year, ENTC', 3.5, 'Hostel facilities are limited and schedules are strict, but coding placements are among the strongest in Pune.', true),
  ('vit', 'Rohan P.', 'Final Year, Mech', 4.0, 'Core placements are steady and many students transition into product/analytics roles. Labs and clubs are active.', true),
  ('spit-mumbai', 'Sneha D.', '3rd Year, CS', 5.0, 'Great peer group and strong Mumbai recruiter access. Hackathons and technical societies run every month.', true),
  ('walchand', 'Vikram B.', '1st Year, Civil', 4.0, 'Strict 75% attendance policy can feel intense, but the 90-acre campus is peaceful and seniors are supportive.', true),
  ('cummins-pune', 'Anjali T.', 'Alumni, 2025', 4.5, 'Got placed in a top product company thanks to the T&P cell mock interviews and technical prep tracks.', true)
) as v(college_id, author, year, rating, text, verified)
where not exists (
  select 1 from public.reviews r where r.college_id = v.college_id and r.author = v.author
);

insert into public.clubs (id, name, category, members, description, icon, next_event, next_event_date) values
  ('c1', 'Google Developer Student Club', 'Technical', 250, 'Learn, build, and grow with Google technologies.', '💻', 'Web Dev Bootcamp', 'Today'),
  ('c2', 'Robotics Society', 'Technical', 120, 'Building robots and participating in hackathons.', '🤖', 'Line Follower Comp', 'Tomorrow'),
  ('c3', 'Art & Photography Club', 'Cultural', 180, 'Capturing moments and expressing creativity.', '📸', 'Campus Photowalk', 'This Weekend'),
  ('c4', 'E-Cell', 'Technical', 300, 'Fostering entrepreneurship and innovation.', '🚀', 'Pitch Deck Workshop', 'Next Week'),
  ('c5', 'Drama Society', 'Cultural', 90, 'Acting, directing, and stage production.', '🎭', null, null),
  ('c6', 'Sports Committee', 'Sports', 400, 'Organizing inter and intra college sports events.', '⚽', 'Annual Sports Meet', 'Next Month'),
  ('c7', 'NSS', 'Social', 500, 'National Service Scheme - Social service initiatives.', '🤝', null, null),
  ('c8', 'Debate Society', 'Cultural', 60, 'Master the art of argumentation and public speaking.', '🎙️', 'Model UN Prep', 'Today')
on conflict do nothing;

insert into public.events (id, name, time, icon, club, location) values
  ('e1', 'Web Dev Bootcamp Day 1', '4:00 PM', '💻', 'GDSC', 'Lab 301'),
  ('e2', 'Model UN Prep Session', '5:30 PM', '🎙️', 'Debate Society', 'Room 210'),
  ('e3', 'Dance Team Auditions', '6:00 PM', '💃', 'Cultural Committee', 'Main Auditorium'),
  ('e4', 'Intro to Machine Learning', '4:30 PM', '🧠', 'AI Club', 'Seminar Hall B'),
  ('e5', 'Basketball Team Selection', '5:00 PM', '🏀', 'Sports Committee', 'College Court'),
  ('e6', 'Resume Building Workshop', '3:00 PM', '📄', 'Training & Placement', 'Virtual (Zoom)')
on conflict do nothing;

insert into public.opportunities (id, title, description, skill_required, reward, posted_by, deadline, type) values
  ('o1', 'Frontend Developer for Startup', 'Need a React developer to build a landing page for an ed-tech startup.', 'React.js', '₹5,000', 'Alumni Network', '2026-12-28', 'Freelance'),
  ('o2', 'UI Designer for App', 'Looking for a designer to create wireframes and mockups for a campus app.', 'Figma / UI/UX', '₹3,000', 'E-Cell', '2026-12-24', 'Project'),
  ('o3', 'Content Writer for Tech Blog', 'Write 4 articles per month on emerging tech trends.', 'Technical Writing', '₹2,000/month', 'Tech Club', '2027-01-10', 'Internship'),
  ('o4', 'Video Editor for College Fest', 'Edit promo videos and daily recap reels for the cultural fest.', 'Premiere Pro / Final Cut', 'Free Entry & Merch + ₹1500', 'Cultural Committee', '2026-12-22', 'Project'),
  ('o5', 'React Native Developer', 'Help build a mobile version of the student portal.', 'React Native', '₹8,000', 'IT Dept', '2027-01-15', 'Freelance')
on conflict (id) do update set deadline = excluded.deadline;

delete from public.skills where user_id is null;
insert into public.skills (name, level, category) values
  ('React.js', 'Intermediate', 'Frontend'),
  ('Node.js', 'Beginner', 'Backend'),
  ('UI/UX Design', 'Advanced', 'Design'),
  ('Python', 'Intermediate', 'Programming'),
  ('Data Structures', 'Intermediate', 'CS Core'),
  ('Public Speaking', 'Advanced', 'Soft Skills')
on conflict do nothing;

delete from public.issues where created_by is null;
insert into public.issues (title, description, category, status, upvotes, assigned_to, created_at) values
  ('Wi-Fi in Library is down', 'The Wi-Fi router on the 2nd floor of the library has been down since yesterday.', 'Infrastructure', 'In Progress', 45, 'IT Dept', '2026-12-01'),
  ('Water cooler in CS building leaking', 'Water is leaking from the cooler near lab 204, causing a slippery floor.', 'Infrastructure', 'Open', 82, null, '2026-12-03'),
  ('Request for extended library hours during midterms', 'Can we keep the library open until 11 PM during the midterm week?', 'Academic', 'Resolved', 120, 'Librarian', '2026-11-26'),
  ('Canteen food quality dropping', 'The thali served in the main canteen has been very oily lately.', 'Canteen', 'Open', 210, null, '2026-12-05'),
  ('Hostel A washing machines not working', '3 out of 5 washing machines in Hostel A are out of order.', 'Hostel', 'In Progress', 65, 'Hostel Warden', '2026-11-30'),
  ('Bus schedule not followed', 'The 8:30 AM bus from the station is consistently 15 mins late.', 'Transport', 'Open', 95, null, '2026-12-07')
on conflict do nothing;

