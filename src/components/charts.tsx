import { View } from 'react-native';
import Svg, { G, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/typography';
import { shortMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useMoneyFormat } from '@/lib/store';
import { ProgressBar, Row, Txt } from './ui';

/** Paired income/expense bars per month. */
export function MonthBars({ data, width }: { data: { month: string; income: number; expense: number }[]; width: number }) {
  const { c } = useTheme();
  const height = 150;
  const labelH = 20;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const slot = width / Math.max(1, data.length);
  const barW = Math.min(14, slot / 3.2);
  const chartH = height - labelH - 6;
  return (
    <View>
      <Svg width={width} height={height}>
        {data.map((d, i) => {
          const x = i * slot + slot / 2;
          const hi = Math.max(d.income > 0 ? 3 : 0, (d.income / max) * chartH);
          const he = Math.max(d.expense > 0 ? 3 : 0, (d.expense / max) * chartH);
          return (
            <G key={d.month}>
              <Rect x={x - barW - 2} y={chartH - hi} width={barW} height={hi} rx={barW / 2.5} fill={c.income} />
              <Rect x={x + 2} y={chartH - he} width={barW} height={he} rx={barW / 2.5} fill={c.expense} />
              <SvgText x={x} y={height - 4} fontSize={11} fontFamily={fonts.bodyBold} fill={c.textSoft} textAnchor="middle">
                {shortMonth(d.month)}
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <Row gap={16} style={{ justifyContent: 'center', marginTop: 4 }}>
        <Legend color={c.income} label="Income" />
        <Legend color={c.expense} label="Spent" />
      </Row>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Txt v="small">{label}</Txt>
    </Row>
  );
}

const CATEGORY_TONES = ['#C8775A', '#D9A441', '#7FA07A', '#7D9BB5', '#9C7A9E', '#C9736F', '#6FA3A0', '#A88B6A'];

/** Ranked list of where the money went, with share-of-total bars. */
export function CategoryBreakdown({ rows, limit = 6 }: { rows: { name: string; emoji: string; total: number }[]; limit?: number }) {
  const fmt = useMoneyFormat();
  const total = rows.reduce((s, r) => s + r.total, 0);
  const top = rows.slice(0, limit);
  const rest = rows.slice(limit).reduce((s, r) => s + r.total, 0);
  const shown = rest > 0 ? [...top, { name: 'Everything else', emoji: '…', total: rest }] : top;
  return (
    <View style={{ gap: 12 }}>
      {shown.map((r, i) => {
        const share = total > 0 ? r.total / total : 0;
        return (
          <View key={r.name} style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                {r.emoji} {r.name}
              </Txt>
              <Txt v="small">
                {formatMoney(r.total, fmt)} · {Math.round(share * 100)}%
              </Txt>
            </Row>
            <ProgressBar fill={share} color={CATEGORY_TONES[i % CATEGORY_TONES.length]} />
          </View>
        );
      })}
    </View>
  );
}
