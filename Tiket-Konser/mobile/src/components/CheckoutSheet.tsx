import { router } from 'expo-router';
import { useEffect } from 'react';

import { Concert, TicketTier } from '@/data/concerts';

interface CheckoutSheetProps {
  visible: boolean;
  concert: Concert;
  tier: TicketTier;
  onClose: () => void;
}

// Legacy modal wrapper kept for backward compatibility; routes to full /checkout flow.
export function CheckoutSheet({ visible, concert, tier, onClose }: CheckoutSheetProps) {
  useEffect(() => {
    if (!visible) return;
    onClose();
    router.push({
      pathname: '/checkout',
      params: { concertId: concert.id, tier: tier.key },
    });
  }, [concert.id, onClose, tier.key, visible]);

  return null;
}
