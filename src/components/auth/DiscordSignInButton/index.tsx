'use client';

import DiscordButton from '@/components/ui/buttons/DiscordButton';
import useStartOAuthMutation from '@/hooks/mutations/auth/useStartOAuthMutation';

interface IDiscordSignInButtonProps {
  label?: string;
}

const DiscordSignInButton = ({ label }: IDiscordSignInButtonProps) => {
  const startOAuthMutation = useStartOAuthMutation();

  return (
    <DiscordButton
      type="button"
      label={label}
      disabled={startOAuthMutation.isPending}
      onClick={() => startOAuthMutation.mutate({ provider: 'discord', intent: 'login' })}
    />
  );
};

export default DiscordSignInButton;
