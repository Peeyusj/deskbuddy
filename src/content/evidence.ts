/**
 * Evidence page content. Every figure here was checked against the study
 * abstract (PubMed) before inclusion. Keep it that way: no numbers from memory.
 */

export type Verdict = 'small but real' | 'mixed' | 'contested' | 'weak' | 'not supported';

export interface Source {
  label: string;
  url: string;
}

export interface EvidenceTopic {
  id: string;
  title: string;
  verdict: Verdict;
  bottomLine: string;
  findings: string[];
  sources: Source[];
}

const doi = (id: string) => `https://doi.org/${id}`;

export const EVIDENCE: EvidenceTopic[] = [
  {
    id: 'move',
    title: 'Reminders to move',
    verdict: 'small but real',
    bottomLine:
      'Prompts on the computer do get people out of their chairs a little more. The effect is modest, which is why the move reminder is on by default but nothing is promised beyond that.',
    findings: [
      'A 2025 meta-analysis of 18 randomised trials (1,164 office workers) found computer prompts reduced sitting by about 12 minutes per workday and added about 1,030 steps per workday. Work, musculoskeletal and cardiometabolic outcomes leaned in favour of prompts but were not statistically significant. Certainty was low to moderate.',
      'A Cochrane review (2018) found sit-stand desks cut sitting by about 100 minutes a day in the short term. Computer prompts combined with information showed no significant short-term change in total sitting, though one study found fewer long (30+ minute) sitting bouts. Overall evidence quality was low to very low.',
      'In a lab study of 19 overweight or obese adults, 2-minute light walks every 20 minutes lowered the blood sugar response after a meal (5.2 vs 6.9 mmol/L·h) and the insulin response compared with sitting still. This was a single 5-hour session, not a long-term workplace result.',
    ],
    sources: [
      { label: 'Leppe-Zamora et al., Int J Behav Nutr Phys Act, 2025', url: doi('10.1186/s12966-025-01781-0') },
      { label: 'Shrestha et al., Cochrane Database Syst Rev, 2018', url: doi('10.1002/14651858.CD010912.pub5') },
      { label: 'Dunstan et al., Diabetes Care, 2012', url: doi('10.2337/dc11-1931') },
    ],
  },
  {
    id: 'fatigue',
    title: 'Short breaks and tiredness',
    verdict: 'small but real',
    bottomLine: 'Micro-breaks reliably make people feel a bit less tired and a bit more energetic. That is the main honest benefit.',
    findings: [
      'A 2022 meta-analysis of 22 samples (2,335 people) found micro-breaks increased vigour (d = 0.36) and reduced fatigue (d = 0.35). The authors describe both effects as significant but small.',
      'The same analysis found no significant effect on overall performance (d = 0.16, p = 0.116). Performance improved only for less demanding tasks.',
    ],
    sources: [{ label: 'Albulescu et al., PLOS ONE, 2022', url: doi('10.1371/journal.pone.0272460') }],
  },
  {
    id: 'discomfort',
    title: 'Breaks and aches (neck, back, shoulders)',
    verdict: 'mixed',
    bottomLine:
      'Studies disagree. Active breaks where you change posture look the most promising, which is why DeskBuddy shows a specific stretch instead of just "take a break".',
    findings: [
      'A 2018 systematic review of 11 trials found low-quality evidence that breaks reduce discomfort, and moderate-quality evidence that active breaks with a change of posture help with pain and discomfort. Breaks did not harm work output.',
      'A 2025 Cochrane review (9 trials, 626 workers, almost all office workers) rated all evidence as very low certainty. Extra breaks may make little to no difference to back discomfort (SMD −0.04). Its conclusion: the effects on pain are very uncertain.',
    ],
    sources: [
      { label: 'Waongenngarm et al., Applied Ergonomics, 2018', url: doi('10.1016/j.apergo.2017.12.003') },
      { label: 'Luger et al., Cochrane Database Syst Rev, 2025', url: doi('10.1002/14651858.CD012886.pub3') },
    ],
  },
  {
    id: 'posture',
    title: 'Posture and desk setup',
    verdict: 'contested',
    bottomLine:
      'The idea of one "correct" posture is not well supported. What seems to matter is a comfortable setup and changing position often. So the posture check is a quick reset, not a demand to sit perfectly all day, and the desk setup check focuses on making comfortable positions easy.',
    findings: [
      'A 2019 viewpoint by physiotherapy researchers argues there is no strong evidence that one optimal posture exists, or that avoiding "incorrect" postures prevents back pain. Comfortable postures vary between people, and trying different positions may relieve discomfort.',
      'OSHA has no specific standard for computer workstations; its eTool is guidance. It suggests setting the chair height so you can view the monitor without tilting your head back, and warns that a monitor on top of the computer case is too high for most people.',
    ],
    sources: [
      { label: 'Slater et al., J Orthop Sports Phys Ther, 2019', url: doi('10.2519/jospt.2019.0610') },
      { label: 'OSHA Computer Workstations eTool: Monitors', url: 'https://www.osha.gov/etools/computer-workstations/components/monitors' },
    ],
  },
  {
    id: 'eyes',
    title: 'The 20-20-20 rule (look away)',
    verdict: 'contested',
    bottomLine:
      'The evidence goes both ways and the popular "20-20-20" numbers are not well established. That is why the look-away reminder is off by default. Turn it on if your eyes feel tired; it costs 20 seconds.',
    findings: [
      'In a 2023 study, 29 people with eye-strain symptoms used reminder software for two weeks. Dry-eye and eye-strain symptoms went down while the reminders were running, but the improvement had disappeared one week after stopping. Tear film and eye-surface measurements did not change. There was no control group.',
      'Another 2023 study (30 young adults, 40-minute tablet task) found 20-second breaks at different intervals had no significant effect on symptoms, reading speed or accuracy. The authors note there is "relatively little peer-reviewed evidence" for the rule.',
      'A 2025 study (24 young adults, 40-minute reading task) found breaks every 10 minutes, and self-paced breaks, reduced eye irritation and strain compared with no breaks.',
    ],
    sources: [
      { label: 'Talens-Estarelles et al., Cont Lens Anterior Eye, 2023', url: doi('10.1016/j.clae.2022.101744') },
      { label: 'Johnson & Rosenfield, Optom Vis Sci, 2023', url: doi('10.1097/OPX.0000000000001971') },
      { label: 'Redondo et al., Exp Eye Res, 2025', url: doi('10.1016/j.exer.2025.110463') },
    ],
  },
  {
    id: 'water',
    title: 'Drinking water',
    verdict: 'weak',
    bottomLine:
      'Being properly dehydrated does affect attention and mood, but most studies cause dehydration with exercise or heat. How much a water reminder helps someone at a desk is unclear. It is a gentle nudge, nothing more.',
    findings: [
      'A 2018 meta-analysis of 33 studies found dehydration impairs cognitive performance with a small overall effect (ES −0.21). Effects were clearer above 2% body-mass loss (ES −0.28) and borderline at 2% or less (ES −0.14).',
      'In a study of 25 women, mild dehydration (about 1.4% of body mass) worsened mood and made tasks feel harder, while most measures of cognitive performance were not affected.',
    ],
    sources: [
      { label: 'Wittbrodt & Millard-Stafford, Med Sci Sports Exerc, 2018', url: doi('10.1249/MSS.0000000000001682') },
      { label: 'Armstrong et al., J Nutr, 2012', url: doi('10.3945/jn.111.142000') },
    ],
  },
  {
    id: 'productivity',
    title: 'Will it make me more productive?',
    verdict: 'not supported',
    bottomLine:
      'No. None of the studies above show a reliable productivity gain, so DeskBuddy will never claim one. The good news: breaks also do not seem to hurt output.',
    findings: [
      'Micro-breaks: no significant effect on overall performance (Albulescu 2022).',
      'Computer prompts: work-related outcomes not statistically significant (Leppe-Zamora 2025).',
      'A 1997 field study of frequent short breaks found no improvement in productivity or well-being at the larger of two sites, and workers took only about half of the added breaks.',
    ],
    sources: [{ label: 'Henning et al., Ergonomics, 1997', url: doi('10.1080/001401397188396') }],
  },
  {
    id: 'fatigue-of-reminders',
    title: 'Why DeskBuddy tries hard not to nag',
    verdict: 'mixed',
    bottomLine:
      'Prompts tend to lose their effect over time, and people ignore reminders that interrupt too much. So DeskBuddy waits for a natural pause, merges reminders, counts time away as a break, and suggests a longer interval when you keep skipping.',
    findings: [
      'In a 6-week trial of activity suggestions on phones, a suggestion first increased steps by 66%, but the effect diminished over time. Suggestions aimed at reducing sitting had no detectable effect.',
      'On the other hand, a 3-month trial with 200 office workers found computer prompts increased sit-to-stand changes by 229%, sustained over the whole study.',
    ],
    sources: [
      { label: 'Klasnja et al., Ann Behav Med, 2019', url: doi('10.1093/abm/kay067') },
      { label: 'Garrett et al., Applied Ergonomics, 2019', url: doi('10.1016/j.apergo.2019.04.003') },
    ],
  },
];
