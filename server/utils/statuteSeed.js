/**
 * Small curated statute set for the firm's seeded practice areas.
 * Not a comprehensive bare-act ingest — expand as needed.
 */
function statuteSeed({ cs1, cs2, cs3, cs4 }) {
  return [
    {
      actName: 'Negotiable Instruments Act, 1881',
      sectionNumber: '138',
      sectionTitle: 'Dishonour of cheque for insufficiency of funds',
      sectionText:
        'Where any cheque drawn by a person on an account maintained by him with a banker for payment of any amount of money to another person from out of that account for the discharge, in whole or in part, of any debt or other liability, is returned by the bank unpaid, either because of the amount of money standing to the credit of that account is insufficient or that it exceeds the amount arranged to be paid from that account by an agreement made with that bank, such person shall be deemed to have committed an offence and shall, without prejudice to any other provisions of this Act, be punished with imprisonment for a term which may be extended to two years, or with fine which may extend to twice the amount of the cheque, or with both — subject to the provisos in the section (presentation, demand notice, and failure to pay within fifteen days).',
      relatedCaseIds: [cs4],
    },
    {
      actName: 'Negotiable Instruments Act, 1881',
      sectionNumber: '141',
      sectionTitle: 'Offences by companies',
      sectionText:
        'If the person committing an offence under section 138 is a company, every person who, at the time the offence was committed, was in charge of, and was responsible to, the company for the conduct of the business of the company, as well as the company, shall be deemed to be guilty of the offence and shall be liable to be proceeded against and punished accordingly — subject to the defences in the section.',
      relatedCaseIds: [cs4],
    },
    {
      actName: 'Negotiable Instruments Act, 1881',
      sectionNumber: '142',
      sectionTitle: 'Cognizance of offences',
      sectionText:
        'Notwithstanding anything contained in the Code of Criminal Procedure, 1973, no court shall take cognizance of any offence punishable under section 138 except upon a complaint, in writing, made by the payee or, as the case may be, the holder in due course of the cheque; and such complaint is made within one month of the date on which the cause of action arises under clause (c) of the proviso to section 138 (extendable on sufficient cause).',
      relatedCaseIds: [cs4],
    },
    {
      actName: 'Hindu Marriage Act, 1955',
      sectionNumber: '13',
      sectionTitle: 'Divorce',
      sectionText:
        'Any marriage solemnized, whether before or after the commencement of this Act, may, on a petition presented by either the husband or the wife, be dissolved by a decree of divorce on the grounds set out in the section, including adultery, cruelty, desertion for not less than two years, conversion, unsoundness of mind, virulent and incurable leprosy, venereal disease in a communicable form, renunciation of the world, or not being heard of as alive for seven years. Additional grounds for the wife are provided in subsection (2). This seed stores the operative opening, not every clause.',
      relatedCaseIds: [cs3],
    },
    {
      actName: 'Hindu Marriage Act, 1955',
      sectionNumber: '13B',
      sectionTitle: 'Divorce by mutual consent',
      sectionText:
        'Subject to the provisions of this Act, a petition for dissolution of marriage by a decree of divorce may be presented to the district court by both the parties to a marriage together, whether such marriage was solemnized before or after the commencement of the Marriage Laws (Amendment) Act, 1976, on the ground that they have been living separately for a period of one year or more, that they have not been able to live together, and that they have mutually agreed that the marriage should be dissolved.',
      relatedCaseIds: [cs3],
    },
    {
      actName: 'Companies Act, 2013',
      sectionNumber: '241',
      sectionTitle: 'Application to Tribunal for relief in cases of oppression, etc.',
      sectionText:
        'Any member of a company who complains that the affairs of the company have been or are being conducted in a manner prejudicial to public interest or in a manner prejudicial or oppressive to him or any other member or members or in a manner prejudicial to the interests of the company, may apply to the Tribunal, provided the membership thresholds in the section are met; the Central Government may also apply where it is of the opinion that the affairs of the company are being conducted in a manner prejudicial to public interest.',
      relatedCaseIds: [cs2],
    },
    {
      actName: 'Companies Act, 2013',
      sectionNumber: '242',
      sectionTitle: 'Powers of Tribunal',
      sectionText:
        'If, on any application under section 241, the Tribunal is of the opinion that the company’s affairs have been or are being conducted in a manner prejudicial or oppressive to any member or members or in a manner prejudicial to public interest or in a manner prejudicial to the interests of the company, and that to wind up the company would unfairly prejudice such member or members, but that otherwise the facts would justify the making of a winding-up order on the ground that it was just and equitable that the company should be wound up, the Tribunal may, with a view to bringing to an end the matters complained of, make such order as it thinks fit.',
      relatedCaseIds: [cs2],
    },
    {
      actName: 'Code of Civil Procedure, 1908',
      sectionNumber: '9',
      sectionTitle: 'Courts to try all civil suits unless barred',
      sectionText:
        'The Courts shall (subject to the provisions herein contained) have jurisdiction to try all suits of a civil nature excepting suits of which their cognizance is either expressly or impliedly barred. Explanation — A suit in which the right to property or to an office is contested is a suit of a civil nature, notwithstanding that such right may depend entirely on the decision of questions as to religious rites or ceremonies.',
      relatedCaseIds: [cs1],
    },
    {
      actName: 'Code of Civil Procedure, 1908',
      sectionNumber: 'Order VII Rule 11',
      sectionTitle: 'Rejection of plaint',
      sectionText:
        'The plaint shall be rejected in the following cases: (a) where it does not disclose a cause of action; (b) where the relief claimed is undervalued, and the plaintiff, on being required by the Court to correct the valuation within a time to be fixed by the Court, fails to do so; (c) where the relief claimed is properly valued, but the plaint is insufficiently stamped, and the plaintiff, on being required by the Court to supply the requisite stamp-paper within a time to be fixed by the Court, fails to do so; (d) where the suit appears from the statement in the plaint to be barred by any law; (e) where it is not filed in duplicate; (f) where the plaintiff fails to comply with the provisions of rule 9.',
      relatedCaseIds: [cs1],
    },
    {
      actName: 'Code of Civil Procedure, 1908',
      sectionNumber: 'Order XXXIX Rules 1–2',
      sectionTitle: 'Temporary injunctions',
      sectionText:
        'Where in any suit it is proved by affidavit or otherwise that any property in dispute in a suit is in danger of being wasted, damaged or alienated by any party to the suit, or wrongfully sold in execution of a decree, or that the defendant threatens, or intends, to remove or dispose of his property with a view to defrauding his creditors, or that the defendant threatens to dispossess the plaintiff or otherwise cause injury to the plaintiff in relation to any property in dispute in the suit, the Court may by order grant a temporary injunction to restrain such act, or make such other order for the purpose of staying and preventing the wasting, damaging, alienation, sale, removal or disposition of the property, or dispossession of the plaintiff, or otherwise causing injury to the plaintiff in relation to any property in dispute in the suit as the Court thinks fit, until the disposal of the suit or until further orders. Rule 2 covers injunction to restrain breach of contract or other injury.',
      relatedCaseIds: [cs1],
    },
    {
      actName: 'Transfer of Property Act, 1882',
      sectionNumber: '54',
      sectionTitle: 'Sale',
      sectionText:
        '“Sale” is a transfer of ownership in exchange for a price paid or promised or part-paid and part-promised. Such transfer, in the case of tangible immovable property of the value of one hundred rupees and upwards, can be made only by a registered instrument. In the case of tangible immovable property of a value less than one hundred rupees, such transfer may be made either by a registered instrument or by delivery of the property. Delivery of tangible immovable property takes place when the seller places the buyer, or such person as he directs, in possession of the property. A contract for the sale of immovable property is a contract that a sale of such property shall take place on terms settled between the parties. It does not, of itself, create any interest in or charge on such property.',
      relatedCaseIds: [cs1],
    },
    {
      actName: 'Indian Evidence Act, 1872',
      sectionNumber: '65B',
      sectionTitle: 'Admissibility of electronic records',
      sectionText:
        'Notwithstanding anything contained in this Act, any information contained in an electronic record which is printed on a paper, stored, recorded or copied in optical or magnetic media produced by a computer (computer output) shall be deemed to be also a document, if the conditions mentioned in this section are satisfied in relation to the information and computer in question, and shall be admissible in any proceedings, without further proof or production of the original, as evidence of any contents of the original or of any fact stated therein of which direct evidence would be admissible. A certificate under subsection (4) is required in the circumstances the section provides.',
      relatedCaseIds: [cs4],
    },
    {
      actName: 'Indian Penal Code, 1860',
      sectionNumber: '406',
      sectionTitle: 'Punishment for criminal breach of trust',
      sectionText:
        'Whoever commits criminal breach of trust shall be punished with imprisonment of either description for a term which may extend to three years, or with fine, or with both.',
      relatedCaseIds: [],
    },
    {
      actName: 'Indian Penal Code, 1860',
      sectionNumber: '420',
      sectionTitle: 'Cheating and dishonestly inducing delivery of property',
      sectionText:
        'Whoever cheats and thereby dishonestly induces the person deceived to deliver any property to any person, or to make, alter or destroy the whole or any part of a valuable security, or anything which is signed or sealed, and which is capable of being converted into a valuable security, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine.',
      relatedCaseIds: [],
    },
    {
      actName: 'Code of Criminal Procedure, 1973',
      sectionNumber: '438',
      sectionTitle: 'Direction for grant of bail to person apprehending arrest',
      sectionText:
        'Where any person has reason to believe that he may be arrested on accusation of having committed a non-bailable offence, he may apply to the High Court or the Court of Session for a direction under this section that in the event of such arrest he shall be released on bail; and that Court may, after taking into consideration, inter alia, the nature and gravity of the accusation, the antecedents of the applicant, and the possibility of the applicant fleeing from justice, either reject the application or issue an interim order for the grant of anticipatory bail.',
      relatedCaseIds: [],
    },
    {
      actName: 'Code of Criminal Procedure, 1973',
      sectionNumber: '482',
      sectionTitle: 'Saving of inherent powers of High Court',
      sectionText:
        'Nothing in this Code shall be deemed to limit or affect the inherent powers of the High Court to make such orders as may be necessary to give effect to any order under this Code, or to prevent abuse of the process of any Court or otherwise to secure the ends of justice.',
      relatedCaseIds: [cs1],
    },
  ];
}

module.exports = { statuteSeed };
