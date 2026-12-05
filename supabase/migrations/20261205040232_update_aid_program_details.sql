-- Update BA program details
update public.aid_programs
set
    name = 'Bantuan Am Persekutuan (BA)',
    description = 'Financial assistance for individuals and families in need residing in the Federal Territories.',
    benefits = 'RM150 to RM500 per month per family.',
    official_url = 'https://ebantuanjkm.jkm.gov.my/spbk/login.jsp',
    last_reviewed_at = '2026-09-15'
where code = 'ba';

-- Update BAT program details
update public.aid_programs
set
    name = 'Bantuan Alat Sokong / Alat Tiruan (BAT)',
    description = 'Assistance for eligible individuals requiring prosthetic devices or assistive equipment.',
    benefits = 'One-off assistance based on the approved equipment cost, up to RM20,000, subject to the applicable approval authority.',
    official_url = 'https://ebantuanjkm.jkm.gov.my/spbk/login.jsp',
    last_reviewed_at = '2026-09-15'
where code = 'bat';

-- Update BPT program details
update public.aid_programs
set
    name = 'Bantuan Penjagaan OKU Terlantar / Pesakit Kronik Terlantar (BPT)',
    description = 'Financial assistance for eligible patients and caregivers requiring ongoing care or continuous medical treatment.',
    benefits = 'RM500 per month per recipient.',
    official_url = 'https://ebantuanjkm.jkm.gov.my/spbk/login.jsp',
    last_reviewed_at = '2026-09-15'
where code = 'bpt';

-- Update BWE program details
update public.aid_programs
set
    description = 'Monthly financial assistance for eligible elderly individuals aged 60 years and above.',
    benefits = 'RM600 per month per recipient.',
    official_url = 'https://ebantuanjkm.jkm.gov.my/spbk/login.jsp',
    last_reviewed_at = '2026-09-14'
where code = 'bwe';

-- Update STR program details
update public.aid_programs
set
    description = 'Government financial assistance for eligible households, elderly individuals without spouses and single individuals.',
    benefits = 'STR 2026 assistance varies according to recipient category, income and number of eligible children. Eligible single recipients receive assistance through SARA.',
    official_url = 'https://bantuantunai.hasil.gov.my/',
    last_reviewed_at = '2026-09-14'
where code = 'str';
