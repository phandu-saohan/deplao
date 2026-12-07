import {
  genderText,
  genderTextFromProfile,
  recipientPhone,
  resolveCampaignPhone,
  substituteCampaignVars,
} from '../../shared/crm/campaignVars';

describe('campaignVars', () => {
  it('resolves phone in priority order: filePhone > crmPhone > profilePhone', () => {
    expect(
      resolveCampaignPhone({ filePhone: '0901', crmPhone: '0902', profilePhone: '0903' })
    ).toBe('0901');
    expect(
      resolveCampaignPhone({ filePhone: '  ', crmPhone: '0902', profilePhone: '0903' })
    ).toBe('0902');
    expect(resolveCampaignPhone({})).toBe('');
  });

  it('extracts recipientPhone from column or phone: prefix', () => {
    expect(recipientPhone('u1', '0911')).toBe('0911');
    expect(recipientPhone('phone:0922', null)).toBe('0922');
    expect(recipientPhone('u1', '')).toBe('');
  });

  it('formats gender values and substitutes template variables', () => {
    expect(genderText(0)).toBe('Nam');
    expect(genderText(1)).toBe('Nữ');
    expect(genderText(2)).toBe('');
    expect(genderTextFromProfile('female')).toBe('Nữ');

    expect(
      substituteCampaignVars('Chào {gender} {name} ({phone}) - {userId}', {
        name: 'An',
        userId: '123',
        gender: 'Nam',
        phone: '0909',
      })
    ).toBe('Chào Nam An (0909) - 123');
  });
});
