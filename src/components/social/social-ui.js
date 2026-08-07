import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useTranslation } from '../../i18n/i18n';
import { useTheme } from '../../theme/theme-provider';

export function SocialTabSet({ badges = {}, options, selected, onSelect }) {
  const { socialStyles: social } = useTheme();
  return (
    <View accessibilityRole="tablist" style={social.tabs}>
      {options.map((option) => {
        const id = typeof option === 'string' ? option : option.id;
        const label = typeof option === 'string' ? option : option.label;
        return <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: selected === id }}
          key={id}
          onPress={() => onSelect(id)}
          style={[social.tab, selected === id && social.tabActive]}
        >
          <Text style={[social.tabText, selected === id && social.tabTextActive]}>{label}</Text>
          {badges[id] > 0 ? <View style={social.tabBadge}><Text style={social.tabBadgeText}>{badges[id] > 99 ? '99+' : badges[id]}</Text></View> : null}
        </Pressable>;
      })}
    </View>
  );
}

export function FighterAvatar({ header = false, large = false }) {
  const { t } = useTranslation();
  const { socialStyles: social } = useTheme();
  return <View accessibilityLabel={t('social.profilePicturePlaceholder')} style={[social.avatar, header && social.headerAvatar, large && social.largeAvatar]} />;
}

export function SocialSearchField({ onChangeText, placeholder, value }) {
  const { colors, socialStyles: social } = useTheme();
  return (
    <View style={social.searchField}>
      <View style={social.searchIcon}><View style={social.searchIconCircle} /><View style={social.searchIconHandle} /></View>
      <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} returnKeyType="search" style={social.searchInput} value={value} />
    </View>
  );
}

export function LoadingState() {
  const { colors, socialStyles: social } = useTheme();
  return <View style={social.state}><ActivityIndicator color={colors.red} size="large" /></View>;
}

export function ErrorState({ message, onRetry }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  return <View style={social.state}><Text style={styles.error}>{message}</Text><Pressable accessibilityRole="button" onPress={onRetry}><Text style={styles.retryText}>{t('common.retry')}</Text></Pressable></View>;
}
