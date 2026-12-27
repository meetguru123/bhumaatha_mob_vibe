import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { Inline, parseMarkdown } from '../../lib/blogMarkdown';
import { SmartImage } from '../common/SmartImage';

const Spans: React.FC<{ xs: Inline[] }> = ({ xs }) => (
  <>
    {xs.map((x, i) =>
      x.t === 'text' ? (
        x.v
      ) : x.t === 'bold' ? (
        <Text key={i} style={styles.bold}><Spans xs={x.v} /></Text>
      ) : x.t === 'italic' ? (
        <Text key={i} style={styles.italic}><Spans xs={x.v} /></Text>
      ) : (
        <Text key={i} style={styles.link} onPress={() => Linking.openURL(x.href).catch(() => {})} accessibilityRole="link">
          <Spans xs={x.v} />
        </Text>
      ),
    )}
  </>
);

/** Renders a blog post written in the admin's editor (same parser as the admin preview). */
export const BlogBody: React.FC<{ md: string }> = ({ md }) => (
  <View>
    {parseMarkdown(md).map((b, i) => {
      switch (b.t) {
        case 'h2':
          return <Text key={i} style={styles.h2}><Spans xs={b.v} /></Text>;
        case 'h3':
          return <Text key={i} style={styles.h3}><Spans xs={b.v} /></Text>;
        case 'p':
          return <Text key={i} style={styles.p}><Spans xs={b.v} /></Text>;
        case 'quote':
          return <View key={i} style={styles.quote}><Text style={styles.quoteText}><Spans xs={b.v} /></Text></View>;
        case 'ul':
        case 'ol':
          return (
            <View key={i} style={styles.list}>
              {b.items.map((it, j) => (
                <View key={j} style={styles.li}>
                  <Text style={styles.bullet}>{b.t === 'ul' ? '•' : `${j + 1}.`}</Text>
                  <Text style={styles.liText}><Spans xs={it} /></Text>
                </View>
              ))}
            </View>
          );
        case 'img':
          return (
            <View key={i} style={styles.fig}>
              <SmartImage uri={b.src} style={styles.img} />
              {!!b.alt && <Text style={styles.caption}>{b.alt}</Text>}
            </View>
          );
        case 'hr':
          return <View key={i} style={styles.hr} />;
      }
    })}
  </View>
);

const styles = StyleSheet.create({
  h2: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginTop: 22, marginBottom: 8, lineHeight: 32 },
  h3: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textMain, marginTop: 16, marginBottom: 6 },
  p: { fontSize: 17, color: Colors.textMain, lineHeight: 28, marginBottom: 14 },
  bold: { fontWeight: '800' },
  italic: { fontStyle: 'italic' },
  link: { color: Colors.primary, textDecorationLine: 'underline', fontWeight: '700' },
  quote: { borderLeftWidth: 4, borderLeftColor: Colors.primary, backgroundColor: `${Colors.primary}10`, paddingVertical: 12, paddingHorizontal: 16, borderRadius: Radius.sm, marginBottom: 16 },
  quoteText: { fontSize: 17, fontStyle: 'italic', color: Colors.textMain, lineHeight: 27 },
  list: { marginBottom: 14, gap: 6 },
  li: { flexDirection: 'row', gap: 10, paddingRight: 8 },
  bullet: { fontSize: 17, color: Colors.primary, fontWeight: '900', minWidth: 18, lineHeight: 27 },
  liText: { flex: 1, fontSize: 17, color: Colors.textMain, lineHeight: 27 },
  fig: { marginBottom: 16 },
  img: { width: '100%', height: 220, borderRadius: Radius.lg },
  caption: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', marginTop: 6 },
  hr: { height: 1, backgroundColor: Colors.border, marginVertical: 20 },
});
