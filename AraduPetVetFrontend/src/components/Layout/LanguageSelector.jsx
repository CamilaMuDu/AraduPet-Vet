import { Box, MenuItem, Select, Tooltip } from '@mui/material';
import TranslateIcon from '@mui/icons-material/Translate';
import { useTranslation } from 'react-i18next';

export default function LanguageSelector() {
  const { t, i18n } = useTranslation('common');
  const idioma = i18n.resolvedLanguage === 'en' ? 'en' : 'es';

  const cambiarIdioma = (event) => {
    i18n.changeLanguage(event.target.value);
  };

  return (
    <Tooltip title={t('language.select')}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mx: 1 }}>
        <TranslateIcon color="primary" fontSize="small" />
        <Select
          size="small"
          value={idioma}
          onChange={cambiarIdioma}
          inputProps={{ 'aria-label': t('language.select') }}
          sx={{
            minWidth: 67,
            height: 34,
            color: 'primary.main',
            fontSize: '0.8rem',
            '& .MuiSelect-select': { py: 0.5, pl: 1 },
          }}
        >
          <MenuItem value="es">ES</MenuItem>
          <MenuItem value="en">EN</MenuItem>
        </Select>
      </Box>
    </Tooltip>
  );
}
