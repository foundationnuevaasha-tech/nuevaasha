import type { Cms } from "../../shared/types";

/**
 * Initial CMS content.
 *
 * Everything marked `sample: true` (or titled "Sample …") is PLACEHOLDER content for the
 * prototype review and must be replaced with foundation-supplied, verified content.
 * All other text is migrated from https://www.nuevaasha.org/ (audited 19 Nov 2026), except the
 * scholarship amounts, which were supplied in the project brief.
 */

const T = "2026-11-19T09:00:00.000Z";

import { FIELD } from "../../shared/field-photos";
export { FIELD };

export const seed: Cms = {
  version: 1,

  media: [
    { id: "m-classroom", ...FIELD.classroom, source: "existing-site", note: "Field photo · Lohanipur, 3 Nov 2026" },
    { id: "m-children", ...FIELD.children, source: "existing-site", note: "Field photo" },
    { id: "m-slates", ...FIELD.slates, source: "existing-site", note: "Field photo" },
    { id: "m-sneha-k", ...FIELD.snehaKadamkuan, source: "existing-site", note: "Field photo · Kadamkuan, 22 Oct 2026" },
    { id: "m-sneha-l", ...FIELD.snehaLohanipur, source: "existing-site", note: "Field photo · Lohanipur, 1 Oct 2026" },
    { id: "m-stars", src: "/images/naf-stars.jpg", alt: "NAF Stars 2025 scholarship alert flyer", source: "existing-site" },
    { id: "m-stars26", src: "/images/stars-2026.jpg", alt: "NAF Stars 2026 banner: Girls' Higher Education Scholarship Program, Bihar", source: "existing-site" },
  ],

  slides: [
    {
      id: "s1",
      image: FIELD.slates.src,
      alt: FIELD.slates.alt,
      heading: "Creating Opportunities, Building Lives.",
      description: "Join us in transforming lives through education for every girl child. Together, we can make a difference.",
      ctaLabel: "Donate Now",
      ctaHref: "/donate",
      enabled: true,
      status: "published",
      order: 1,
      updatedAt: T,
    },
    {
      id: "s2",
      image: FIELD.snehaKadamkuan.src,
      alt: FIELD.snehaKadamkuan.alt,
      heading: "NAF Stars Scholarships",
      description: "Helping girls in Bihar continue their education after Class 10 and Class 12, through scholarships, mentoring and career guidance.",
      ctaLabel: "View scholarships",
      ctaHref: "/scholarships",
      enabled: true,
      status: "published",
      order: 2,
      updatedAt: T,
    },
    {
      id: "s3",
      image: FIELD.snehaLohanipur.src,
      alt: FIELD.snehaLohanipur.alt,
      heading: "Women & Community Empowerment",
      description: "Grassroots programmes in health and hygiene, digital literacy and entrepreneurship, rights awareness and vocational skills.",
      ctaLabel: "Explore our projects",
      ctaHref: "/projects",
      enabled: true,
      status: "published",
      order: 3,
      updatedAt: T,
    },
    {
      id: "s4",
      image: FIELD.classroom.src,
      alt: FIELD.classroom.alt,
      heading: "Draft slide (hidden)",
      description: "Example of an unpublished slide. Publish it from Admin → Homepage carousel to show it on the homepage.",
      ctaLabel: "",
      ctaHref: "",
      enabled: true,
      status: "draft",
      order: 4,
      updatedAt: T,
    },
  ],

  projects: [
    {
      id: "p-stars",
      slug: "naf-stars",
      legacyPath: "/naf-stars",
      title: "NAF Stars Scholarship Program",
      shortName: "NAF Stars",
      category: "Scholarships",
      subtitle: "Empowering marginalised girls with education, mentorship, and opportunities to build a brighter future.",
      summary: "Empowering marginalised girls with education, mentorship, and opportunities to build a brighter future.",
      image: "/images/naf-stars.jpg",
      gallery: ["/images/stars-2026.jpg", FIELD.snehaKadamkuan.src],
      location: "Bihar",
      intro: {
        title: "100 Girls. 1 Mission. New Hope",
        body: "Supporting girls from SC/ST/OBC/minority backgrounds who’ve completed Class 10 but face dropout risks.",
      },
      features: [
        {
          title: "Scholarship Support",
          body: "Providing financial assistance to aspiring girls from marginalised and economically disadvantaged families, helping them continue their education after Class 10.",
        },
        { title: "Career Guidance", body: "Offering mentorship, and guidance to prepare students for higher education and future careers." },
        {
          title: "Leadership & Empowerment",
          body: "Building confidence, leadership skills, and life skills so young women can become role models in their communities.",
        },
      ],
      activities: [
        "Tuition, exams, transport, and digital access",
        "Anaemia control and menstrual hygiene kits",
        "Life skills, mentorship, and local role models",
        "Pay-it-forward pledge: Graduates mentor or give back ₹6,000/year when employed",
      ],
      outcomes: ["95% retention", "Marriage delayed to age 21+", "80% higher education or job placement"],
      projectStatus: "ongoing",
      status: "published",
      order: 1,
      publishedAt: T,
      seoTitle: "NAF Stars Scholarship Program",
      seoDescription: "Scholarships, mentoring and leadership support for marginalised girls in Bihar to continue their education after Class 10.",
    },
    {
      id: "p-career",
      slug: "career-guidance",
      legacyPath: "/naf-carrer-guidance",
      title: "Career Guidance for a Better Future",
      shortName: "NAF Career Guidance",
      category: "Education",
      subtitle:
        "At Nueva Asha Foundation, we help students discover their strengths, explore career options, and build the skills and confidence they need to achieve their goals.",
      summary: "Helping students discover their strengths, explore career options, and build the skills and confidence they need to achieve their goals.",
      image: FIELD.snehaLohanipur.src,
      gallery: [],
      location: "Bihar",
      intro: {
        title: "Guidance Today, Success Tomorrow",
        body: "Choosing the right career path can be challenging. Our career guidance program empowers students with the right information, skills, and mentorship to make informed decisions about their future.",
      },
      features: [],
      activities: [],
      outcomes: [
        "Discover your strengths and interests",
        "Explore diverse career opportunities",
        "Receive expert counseling and mentorship",
        "Build confidence and clarity for your future",
      ],
      projectStatus: "ongoing",
      status: "published",
      order: 2,
      publishedAt: T,
      seoTitle: "Career Guidance",
      seoDescription: "Career guidance and mentorship that helps students in Bihar make informed decisions about their future.",
    },
    {
      id: "p-slum",
      slug: "slum-children-education",
      legacyPath: "/slum-chidren-education",
      title: "Slum Education & Community Development",
      shortName: "Slum Children Education",
      category: "Community",
      subtitle: "Bringing Hope, Education, and Opportunity to Urban Slum Communities",
      summary: "Bringing Hope, Education, and Opportunity to Urban Slum Communities",
      image: FIELD.classroom.src,
      gallery: [],
      location: "Patna, Bihar",
      features: [
        {
          title: "Education for Every Child",
          body: "Every child deserves the right to learn. By focusing on children living in underserved communities, we are unlocking potential, fostering long-term opportunities, and breaking the cycle of poverty from the ground up. Join us in making quality education accessible to all.",
        },
        {
          title: "Girl Child Empowerment",
          body: "Every girl deserves the chance to shape her own future. By ensuring that girls in underserved communities have the resources to complete their education, we are dismantling barriers, building confident leaders, and helping them confidently pursue their dreams. When you empower a girl, you transform an entire community.",
        },
        {
          title: "Health & Wellbeing",
          body: "Healthy children learn better and build brighter futures. By providing essential healthcare, nutrition programs, and wellness education to underserved communities, we ensure that every child is physically and mentally equipped to succeed. True empowerment begins with a healthy foundation.",
        },
      ],
      activities: [],
      outcomes: [],
      projectStatus: "ongoing",
      status: "published",
      order: 3,
      publishedAt: T,
      seoTitle: "Slum Education & Community Development",
      seoDescription: "Education, girl child empowerment and health programmes for children in urban slum communities.",
    },
  ],

  posts: [
    {
      id: "b1",
      slug: "education-for-every-child",
      title: "Education for Every Child",
      excerpt:
        "Every child deserves access to quality education. Learn how our educational support programs are helping students continue their studies and build brighter futures.",
      image: FIELD.slates.src,
      body: `Education is the foundation of a brighter future. At Nueva Asha Foundation, we believe that every child deserves access to quality education, regardless of their financial background or social circumstances.

Many children face challenges such as lack of school supplies, limited learning resources, and financial difficulties that prevent them from continuing their studies. Through our education initiatives, we strive to remove these barriers and create opportunities for children to learn, grow, and achieve their dreams.

Our programs focus on supporting students through educational resources, mentorship, scholarships, and career guidance. We encourage children to stay in school, develop confidence, and build the skills needed for a successful future.

Education not only transforms individual lives but also strengthens families and communities. When children receive the support they need to learn, they become empowered to create positive change in society.

At Nueva Asha Foundation, we are committed to nurturing young minds and helping students reach their full potential. Together with our supporters, volunteers, and partners, we continue working toward a future where every child has the opportunity to learn and succeed.

## Join Our Mission

By supporting education, you help create opportunities that can change a child's life forever. Together, we can build a future where every child has access to the knowledge and skills needed to succeed.`,
      category: "Educational initiatives",
      author: "Nueva Asha Foundation",
      status: "published",
      publishedAt: T,
      undated: true,
      seoTitle: "Education for Every Child",
      seoDescription: "How Nueva Asha Foundation's education initiatives help children stay in school and build brighter futures.",
      gallery: [],
    },
    {
      id: "b2",
      slug: "empowering-girls-through-education",
      title: "Empowering Girls Through Education",
      excerpt:
        "Education empowers girls to become confident leaders and changemakers. Explore how scholarships and mentorship are creating new opportunities for young girls.",
      image: FIELD.snehaKadamkuan.src,
      body: `Education is one of the most powerful tools for empowering girls and creating lasting social change. When girls receive quality education, they gain the knowledge, confidence, and skills needed to build successful futures.

At Nueva Asha Foundation, we work to ensure that girls have access to educational opportunities regardless of their economic background. Through scholarships, mentorship, and career guidance, we help young girls continue their studies and pursue their dreams.

Educated girls are more likely to become leaders, contribute to their communities, and inspire future generations. By investing in girls' education today, we are building a stronger and more equitable tomorrow.

## Join Our Mission

Together, we can empower girls through education and create opportunities that transform lives.`,
      category: "Educational initiatives",
      author: "Nueva Asha Foundation",
      status: "published",
      publishedAt: T,
      undated: true,
      seoTitle: "Empowering Girls Through Education",
      seoDescription: "Scholarships, mentorship and career guidance that help girls continue their studies.",
      gallery: [],
    },
    {
      id: "b3",
      slug: "scholarships-opening-doors-to-opportunity",
      title: "Scholarships: Opening Doors to Opportunity",
      excerpt:
        "Financial challenges should never prevent a child from receiving an education. Scholarships provide deserving students with the support they need to continue their studies and achieve their goals.",
      image: "/images/stars-2026.jpg",
      body: `Financial challenges should never prevent a child from receiving an education. Scholarships provide deserving students with the support they need to continue their studies and achieve their goals.

Nueva Asha Foundation offers educational assistance to students from disadvantaged backgrounds, helping them access learning resources and remain focused on their education.

Every scholarship is an investment in a brighter future and a stronger community.

## Benefits

- Increased School Attendance
- Better Academic Performance
- Higher Education Opportunities`,
      category: "Scholarship updates",
      author: "Nueva Asha Foundation",
      status: "published",
      publishedAt: T,
      undated: true,
      seoTitle: "Scholarships: Opening Doors to Opportunity",
      seoDescription: "Why scholarships matter for students from disadvantaged backgrounds.",
      gallery: [],
    },
    {
      id: "b4",
      slug: "career-guidance-for-students",
      title: "Career Guidance for Students",
      excerpt: "Choosing the right career path can be one of the most important decisions in a student's life.",
      image: FIELD.snehaLohanipur.src,
      body: `Choosing the right career path can be one of the most important decisions in a student's life. With countless educational options and career opportunities available today, many students often feel confused about which direction to take. Career guidance plays a vital role in helping young people understand their strengths, interests, talents, and aspirations so they can make informed decisions about their future.

At Nueva Asha Foundation, we believe that every student deserves access to proper guidance and mentorship. Many students, especially those from underserved communities, may not have access to career counseling or information about higher education opportunities. Our career guidance initiatives are designed to bridge this gap and empower students with the knowledge and confidence they need to succeed.

Through mentoring sessions, workshops, and one-on-one counseling, we help students explore different career paths, understand educational requirements, and identify opportunities that align with their goals. Our mentors encourage students to discover their potential and make choices based on their interests and abilities rather than limitations imposed by their circumstances.

We also provide information about various professions, vocational training programs, scholarships, skill development opportunities, and higher education pathways. By exposing students to a wide range of career options, we help them broaden their horizons and dream bigger.

In today's rapidly changing world, success requires more than academic knowledge. Students need critical thinking skills, communication abilities, digital literacy, leadership qualities, and confidence. Our programs focus on developing these essential life skills so that students are prepared not only for employment but also for lifelong learning and personal growth.

Career guidance is not just about choosing a job; it is about helping young people build a meaningful future. When students receive the right support and direction, they are more likely to stay motivated in their studies, achieve their goals, and contribute positively to their communities.

At Nueva Asha Foundation, we are committed to nurturing the next generation of leaders, professionals, entrepreneurs, and changemakers. By connecting students with guidance, mentorship, and opportunities, we help them transform their dreams into reality and create brighter futures for themselves and their families.`,
      category: "Educational initiatives",
      author: "Nueva Asha Foundation",
      status: "published",
      publishedAt: T,
      undated: true,
      seoTitle: "Career Guidance for Students",
      seoDescription: "How mentoring, workshops and counselling help students choose the right career path.",
      gallery: [],
    },
  ],

  stories: [
    {
      id: "st1",
      slug: "khud-ki-pehchaan-kadamkuan",
      title: "“Khud ki Pehchaan”: girls in Kadamkuan map who they are",
      kind: "Field story",
      excerpt: "At a Project Sneha session in Kadamkuan, adolescent girls filled in a “Know Yourself” worksheet: their name, age, schooling and hopes, written down and held up with pride.",
      body: `On 22 October 2026, a group of adolescent girls gathered in Kadamkuan, Patna, for a Project Sneha adolescent and youth training session run by Nueva Asha Foundation.

## Starting with “who am I?”

The session began with a worksheet called **खुद की पहचान** (*Khud ki Pehchaan*, “Know Yourself”). At its centre is a circle marked **मेरी पहचान**, “My identity”. Around it are smaller circles, each asking about one part of a girl’s life: her name, her age, her education, and what she hopes for.

The exercise asks each girl to describe herself in her own words, not only as someone’s daughter or sister, but as a person with her own interests and plans.

## Why it matters

Project Sneha is Nueva Asha Foundation’s training for adolescent girls and young women. Putting into words who you are and what you want is a first step towards speaking up for your own education and future.

At the end of the session, the girls held up their finished worksheets together for a group photo.`,
      image: FIELD.snehaKadamkuan.src,
      gallery: [{"src":"/images/field/project-sneha-kadamkuan.jpg","caption":"Girls with their “Khud ki Pehchaan” (Know Yourself) worksheets, Project Sneha, Kadamkuan, Patna (22 October 2026)."}],
      consentRecorded: false,
      // Field notes written from the photographs; the foundation should confirm the details, then record approval.
      sample: true,
      status: "published",
      publishedAt: T,
    },
    {
      id: "st2",
      slug: "gandhi-jayanti-circle-lohanipur",
      title: "A conversation circle in Lohanipur, the day before Gandhi Jayanti",
      kind: "Field story",
      excerpt: "Sitting together on the learning-centre floor, girls and young women in Lohanipur learnt about Mahatma Gandhi’s life with their facilitator, a day before Gandhi Jayanti.",
      body: `On 1 October 2026, a day before Gandhi Jayanti, girls and young women in Lohanipur, Patna, met for a Project Sneha adolescent and youth training session.

## Learning together, in a circle

The group sat together on a mat in the learning centre, facing their facilitator. On the chalkboard behind her, notes in Hindi set out the day’s topic: Gandhi Jayanti, celebrated every year on 2 October, and the life of Mahatma Gandhi, born in Gujarat in 1869.

The session was a conversation rather than a lecture: the facilitator talked the group through each point and the girls listened and joined in.

## A space to learn and speak

Project Sneha is Nueva Asha Foundation’s training for adolescent girls and young women. Its sessions give them a space of their own to learn, ask questions and speak with confidence.`,
      image: FIELD.snehaLohanipur.src,
      gallery: [{"src":"/images/field/project-sneha-lohanipur.jpg","caption":"A Project Sneha session in Lohanipur, Patna, the day before Gandhi Jayanti (1 October 2026)."}],
      consentRecorded: false,
      // Field notes written from the photographs; the foundation should confirm the details, then record approval.
      sample: true,
      status: "published",
      publishedAt: T,
    },
    {
      id: "st3",
      slug: "a-full-room-at-the-learning-centre",
      title: "A full room at the learning centre",
      kind: "Community experience",
      excerpt: "Between brick walls and bamboo poles, dozens of children from the neighbourhood sit shoulder to shoulder on a bright mat, with notebooks open and ready to learn.",
      body: `Our learning centre is simple: brick walls, bamboo poles, a notice board and a colourful mat on the floor. On a busy day, the room fills right up, with dozens of children sitting shoulder to shoulder, notebooks open, waiting for the lesson to begin.

## Learning close to home

The centre is part of our Slum Education & Community Development programme, which brings education and opportunity to children in urban slum communities, close to where they live. On their slates, children practise Hindi and English letters and numbers, and show them off proudly when they get them right.

## More than a classroom

For the neighbourhood, the centre is a place where every child, girls included, is expected to learn and encouraged to keep going. Each child who keeps coming back is a step towards our goal: education for every child, and for every girl child in particular.`,
      image: FIELD.children.src,
      gallery: [{"src":"/images/field/learning-centre-children.jpg","caption":"Children gathered for a lesson at the learning centre."},{"src":"/images/field/learning-centre-slates.jpg","caption":"Children holding up the letters and numbers they have written on their slates."}],
      consentRecorded: false,
      // Field notes written from the photographs; the foundation should confirm the details, then record approval.
      sample: true,
      status: "published",
      publishedAt: T,
    },
  ],

  albums: [
    { id: "a1", slug: "naf-stars", title: "NAF Stars", category: "Scholarships", description: "Scholarship programme campaign material from the current website.", cover: "/images/naf-stars.jpg", order: 1 },
    { id: "a2", slug: "learning-centre", title: "Learning centre, Lohanipur", category: "Slum children education", description: "Children learning together at the learning centre in Lohanipur, Patna.", cover: FIELD.classroom.src, order: 2 },
    { id: "a3", slug: "project-sneha", title: "Project Sneha: adolescent & youth training", category: "Girls & youth", description: "Adolescent and youth training sessions in Lohanipur and Kadamkuan, Patna.", cover: FIELD.snehaKadamkuan.src, order: 3 },
  ],

  images: [
    { id: "g1", albumId: "a1", src: "/images/naf-stars.jpg", alt: "NAF Stars 2025 scholarship alert flyer", caption: "NAF Stars 2025 scholarship alert", order: 1 },
    { id: "g2", albumId: "a1", src: "/images/stars-2026.jpg", alt: "NAF Stars 2026 banner: Girls' Higher Education Scholarship Program, Bihar", caption: "NAF Stars 2026: Girls’ Higher Education Scholarship Program, Bihar", order: 2 },
    { id: "g3", albumId: "a2", ...FIELD.classroom, caption: "A lesson at the learning centre, Lohanipur (November 2026)", order: 1 },
    { id: "g4", albumId: "a2", ...FIELD.slates, caption: "Showing what we have learned: letters and numbers on slates", order: 2 },
    { id: "g5", albumId: "a2", ...FIELD.children, caption: "Children at the learning centre", order: 3 },
    { id: "g6", albumId: "a3", ...FIELD.snehaLohanipur, caption: "Project Sneha training session, Lohanipur (October 2026)", order: 1 },
    { id: "g7", albumId: "a3", ...FIELD.snehaKadamkuan, caption: "“Khud ki pehchaan” (self-identity) activity, Kadamkuan (October 2026)", order: 2 },
  ],

  partners: [
    { id: "pt1", name: "Sample partner A", category: "Programme partner", description: "Placeholder. Only verified partners with approved logos will be listed.", website: "", logo: "", enabled: true, order: 1, sample: true },
    { id: "pt2", name: "Sample partner B", category: "CSR supporter", description: "Placeholder. Only verified partners with approved logos will be listed.", website: "", logo: "", enabled: true, order: 2, sample: true },
    { id: "pt3", name: "Sample partner C", category: "Academic partner", description: "Placeholder. Only verified partners with approved logos will be listed.", website: "", logo: "", enabled: true, order: 3, sample: true },
  ],

  scholarships: [
    {
      id: "sch-ugpg",
      title: "Undergraduate & Postgraduate",
      audience: "Girl students pursuing graduation or post-graduation",
      amount: 60000,
      period: "per year",
      description: "For girls who have completed Class 12 or graduation from a recognised institution in Bihar and are seeking admission to graduation, post-graduation or higher courses.",
      enabled: true,
      order: 1,
    },
    {
      id: "sch-1112",
      title: "Class 11 & Class 12",
      audience: "Girl students pursuing +2 (Class 11/12)",
      amount: 12000,
      period: "per year",
      description: "For girls who have completed Class 10 from a recognised school in Bihar and are seeking admission to +2 (Class 11/12) in Bihar.",
      enabled: true,
      order: 2,
    },
  ],

  scholarshipPage: {
    intro:
      "The NAF Stars scholarship programme supports girls from marginalised and economically disadvantaged families in Bihar so that they can continue their education after Class 10 and beyond.",
    objectives: [
      "Providing financial assistance so girls can continue their education after Class 10",
      "Offering mentorship and guidance to prepare students for higher education and future careers",
      "Building confidence, leadership skills, and life skills so young women can become role models in their communities",
    ],
    impact: ["95% retention", "Marriage delayed to age 21+", "80% higher education or job placement"],
    enquiry: "For scholarship enquiries, call +91 87091 24026 or email admin@nuevaasha.org.",
  },

  subscribers: [
    {
      id: "sub-sample",
      email: "sample.subscriber@example.org",
      status: "subscribed",
      consentText: "I agree to receive the Nueva Asha Foundation newsletter by email. I can unsubscribe at any time.",
      consentAt: T,
      verifiedAt: T,
      unsubscribedAt: null,
      source: "seed (sample)",
      token: "sample-token-not-real",
      sample: true,
    },
  ],
  consentEvents: [
    { id: "ce1", subscriberId: "sub-sample", type: "consent_given", at: T },
    { id: "ce2", subscriberId: "sub-sample", type: "verified", at: T },
  ],
  campaigns: [
    {
      id: "c1",
      subject: "Sample: Monthly update draft",
      body: "This is a sample campaign draft. Campaigns are only sent to verified subscribers, and every email includes an unsubscribe link.",
      status: "draft",
      createdAt: T,
      sentAt: null,
      recipients: 0,
    },
  ],
  issues: [],
  messages: [],
  outbox: [],
  audit: [{ id: "au0", at: T, actor: "system", action: "seed", entity: "cms", detail: "Prototype content migrated from nuevaasha.org" }],

  homeSections: [
    { key: "about", label: "About & mission", enabled: true },
    { key: "whatWeDo", label: "What we do", enabled: true },
    { key: "scholarships", label: "Scholarship highlights", enabled: true },
    { key: "flagship", label: "Flagship programme & impact", enabled: true },
    { key: "projects", label: "Projects", enabled: true },
    { key: "map", label: "Bihar district map", enabled: true },
    { key: "stories", label: "Featured stories", enabled: true },
    { key: "updates", label: "Latest updates (blog)", enabled: true },
    { key: "gallery", label: "Gallery preview", enabled: true },
    { key: "partners", label: "Partners & supporters", enabled: true },
    { key: "taxBenefit", label: "80G tax benefit", enabled: true },
    { key: "sdg", label: "SDG commitment", enabled: true },
    { key: "newsletter", label: "Newsletter sign-up", enabled: true },
    { key: "contact", label: "Contact", enabled: true },
  ],

  // Targets from the NAF Stars programme; "current" is filled in from Admin → Homepage & carousel.
  impactStats: [
    { id: "girls", label: "Girls supported", current: "", target: "100", note: "100 Girls. 1 Mission." },
    { id: "retention", label: "Retention", current: "", target: "95%", note: "Girls stay in school" },
    { id: "marriage", label: "Marriage age", current: "", target: "21+", note: "Marriage delayed to age 21+" },
    { id: "progression", label: "Progression", current: "", target: "80%", note: "Higher education or job placement" },
  ],
};
